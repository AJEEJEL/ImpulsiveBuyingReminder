function classifyItem(name) {
  const tokens = name.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) || [];
  const pairs = tokens.slice(1).map((word, i) => tokens[i] + " " + word);

  const weights = new Map();
  for (const term of [...tokens, ...pairs]) {
    if (!Object.hasOwn(MODEL.vocabulary, term)) continue;
    const index = MODEL.vocabulary[term];
    weights.set(index, (weights.get(index) || 0) + MODEL.idf[index]);
  }
  const length = Math.hypot(...weights.values()) || 1;

  const scores = MODEL.classes.map((_, k) => {
    let score = MODEL.intercept[k];
    for (const [index, weight] of weights) score += MODEL.coef[k][index] * (weight / length);
    return score;
  });

  const exp = scores.map(Math.exp);
  const total = exp.reduce((a, b) => a + b, 0);
  const best = exp.indexOf(Math.max(...exp));
  const category = MODEL.classes[best];
  const confidence = exp[best] / total;
  const group = confidence >= MODEL.minConfidence ? MODEL.groups[category] : "unsure";
  return { category, confidence, group };
}

function personalGroup(result, needs, name) {
  if (result.category === "komputer_laptop" && /\bgaming\b/i.test(name)) {
    return needs.includes("gaming") ? "need" : "want";
  }
  if (result.group === "unsure") return "unsure";
  if (result.group === "need" || needs.includes(result.category)) return "need";
  return "want";
}