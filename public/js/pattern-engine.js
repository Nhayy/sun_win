const PatternEngine = {
  analyze(history, prediction, confidence) {
    if (!history || history.length < 5) return { shouldAdjust: false, reason: 'Insufficient history' };
    const recent10 = history.slice(0, 10);
    let correctCount = recent10.filter(h => h.kq_du_doan === 'dung').length;
    let accuracy = (correctCount / recent10.length) * 100;
    if (accuracy < 40 && confidence < 65) {
      return { shouldAdjust: true, adjustedPrediction: prediction === 'tai' ? 'xiu' : 'tai', reason: 'Low accuracy pattern' };
    }
    return { shouldAdjust: false, adjustedPrediction: prediction, reason: 'Pattern valid' };
  }
};
window.PatternEngine = PatternEngine;
