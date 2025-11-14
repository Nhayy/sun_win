const PatternEngine = {
  // Phân tích pattern từ lịch sử dự đoán
  analyze(history, apiPrediction, apiConfidence) {
    if (!history || history.length < 5) {
      return { 
        shouldOverride: false, 
        finalPrediction: apiPrediction,
        finalConfidence: apiConfidence,
        reason: 'Insufficient history' 
      };
    }

    // Đảo ngược array để đảm bảo phần tử đầu tiên là mới nhất
    // (API có thể trả về theo thứ tự chronological: cũ -> mới)
    const sortedHistory = [...history].reverse();
    
    // Debug: Log phiên mới nhất để verify ordering
    if (sortedHistory.length > 0) {
      console.log(`Pattern Analysis - Latest session in history: #${sortedHistory[0].phien || 'N/A'}`);
    }

    // Tính độ chính xác của API trong 10 phiên gần nhất
    const recent10 = sortedHistory.slice(0, 10);
    const correctCount = recent10.filter(h => h.kq_du_doan === 'dung').length;
    const apiAccuracy = (correctCount / recent10.length) * 100;

    // Nếu API có độ chính xác cao (>= 70%) và confidence cao (>= 75%), tin tưởng API
    if (apiAccuracy >= 70 && apiConfidence >= 75) {
      return {
        shouldOverride: false,
        finalPrediction: apiPrediction,
        finalConfidence: apiConfidence,
        reason: `API reliable: ${apiAccuracy.toFixed(1)}% accuracy`
      };
    }

    // Phân tích các pattern từ lịch sử kết quả thực tế
    const recentResults = this.getRecentResults(sortedHistory, 10);
    
    // Phát hiện các pattern
    const streakPattern = this.detectStreak(recentResults);
    const alternatingPattern = this.detectAlternating(recentResults);
    const doublePattern = this.detectDoublePattern(recentResults);
    
    // Nếu phát hiện pattern mạnh và API không chắc chắn, override
    if (apiConfidence < 70) {
      if (streakPattern.detected && streakPattern.confidence > 70) {
        return {
          shouldOverride: true,
          finalPrediction: streakPattern.nextPrediction,
          finalConfidence: streakPattern.confidence,
          reason: `Streak pattern detected: ${streakPattern.length} consecutive ${streakPattern.type}`
        };
      }

      if (alternatingPattern.detected && alternatingPattern.confidence > 70) {
        return {
          shouldOverride: true,
          finalPrediction: alternatingPattern.nextPrediction,
          finalConfidence: alternatingPattern.confidence,
          reason: `Alternating 1-1 pattern detected`
        };
      }

      if (doublePattern.detected && doublePattern.confidence > 65) {
        return {
          shouldOverride: true,
          finalPrediction: doublePattern.nextPrediction,
          finalConfidence: doublePattern.confidence,
          reason: `Double 2-2 pattern detected`
        };
      }
    }

    // Nếu API có độ chính xác thấp và confidence thấp, đảo ngược
    if (apiAccuracy < 40 && apiConfidence < 65) {
      return {
        shouldOverride: true,
        finalPrediction: apiPrediction === 'tai' ? 'xiu' : 'tai',
        finalConfidence: Math.min(apiConfidence + 10, 70),
        reason: `Low API accuracy (${apiAccuracy.toFixed(1)}%), reversing prediction`
      };
    }

    // Mặc định tin tưởng API nhưng điều chỉnh confidence
    let adjustedConfidence = apiConfidence;
    if (apiAccuracy < 60) {
      adjustedConfidence = Math.max(apiConfidence - 10, 50);
    }

    return {
      shouldOverride: false,
      finalPrediction: apiPrediction,
      finalConfidence: adjustedConfidence,
      reason: `Following API with adjusted confidence based on ${apiAccuracy.toFixed(1)}% accuracy`
    };
  },

  // Lấy kết quả thực tế từ lịch sử (tai hoặc xiu)
  getRecentResults(history, count) {
    const results = [];
    for (let i = 0; i < Math.min(count, history.length); i++) {
      const item = history[i];
      // Lấy kết quả thực tế từ lịch sử
      if (item.ket_qua) {
        results.push(item.ket_qua);
      } else if (item.kq_du_doan === 'dung' && item.du_doan) {
        results.push(item.du_doan);
      } else if (item.kq_du_doan === 'sai' && item.du_doan) {
        results.push(item.du_doan === 'tai' ? 'xiu' : 'tai');
      }
    }
    return results;
  },

  // Phát hiện cầu bệt (streak): nhiều kết quả liên tiếp giống nhau
  detectStreak(results) {
    if (results.length < 3) return { detected: false };

    let currentStreak = 1;
    let streakType = results[0];

    for (let i = 1; i < results.length; i++) {
      if (results[i] === streakType) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Nếu có chuỗi >= 3, có khả năng tiếp tục
    if (currentStreak >= 3) {
      // Chuỗi càng dài, confidence càng giảm (vì khả năng đảo chiều tăng)
      let confidence = 75;
      if (currentStreak >= 5) confidence = 70;
      if (currentStreak >= 7) confidence = 60;

      return {
        detected: true,
        length: currentStreak,
        type: streakType,
        nextPrediction: streakType, // Tiếp tục chuỗi
        confidence: confidence
      };
    }

    return { detected: false };
  },

  // Phát hiện cầu 1-1 (alternating): Tai-Xiu-Tai-Xiu
  detectAlternating(results) {
    if (results.length < 4) return { detected: false };

    let isAlternating = true;
    for (let i = 1; i < Math.min(6, results.length); i++) {
      if (results[i] === results[i - 1]) {
        isAlternating = false;
        break;
      }
    }

    if (isAlternating) {
      const nextPrediction = results[0] === 'tai' ? 'xiu' : 'tai';
      return {
        detected: true,
        nextPrediction: nextPrediction,
        confidence: 72
      };
    }

    return { detected: false };
  },

  // Phát hiện cầu 2-2: Tai-Tai-Xiu-Xiu hoặc Xiu-Xiu-Tai-Tai
  detectDoublePattern(results) {
    if (results.length < 4) return { detected: false };

    // Kiểm tra pattern 2-2
    let isDoublePattern = true;
    for (let i = 0; i < Math.min(6, results.length) - 1; i += 2) {
      if (i + 1 < results.length) {
        if (results[i] !== results[i + 1]) {
          isDoublePattern = false;
          break;
        }
        if (i + 2 < results.length && results[i] === results[i + 2]) {
          isDoublePattern = false;
          break;
        }
      }
    }

    if (isDoublePattern) {
      // Nếu 2 kết quả gần nhất giống nhau, dự đoán ngược lại
      if (results[0] === results[1]) {
        const nextPrediction = results[0] === 'tai' ? 'xiu' : 'tai';
        return {
          detected: true,
          nextPrediction: nextPrediction,
          confidence: 68
        };
      } else {
        // Nếu vừa đổi, dự đoán tiếp tục
        return {
          detected: true,
          nextPrediction: results[0],
          confidence: 68
        };
      }
    }

    return { detected: false };
  }
};

window.PatternEngine = PatternEngine;
