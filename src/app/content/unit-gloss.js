// One picometre gloss for both languages. The string tables interpolate it.
export const pmGloss = {
  en: 'a trillionth of a metre',
  vi: 'một phần nghìn tỉ mét',
};

export const pmGlossPlural = {
  en: 'trillionths of a metre',
  vi: pmGloss.vi.replace(/^một /, ''),
};
