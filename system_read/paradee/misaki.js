const E2M = [
  ['ʔˌn̩', 'ʔn'], ['ʔn̩', 'ʔn'],
  ['aɪ', 'I'], ['aʊ', 'W'],
  ['dʒ', 'ʤ'],
  ['eɪ', 'A'], ['e', 'A'],
  ['tʃ', 'ʧ'],
  ['ɔɪ', 'Y'],
  ['ʲo', 'jo'], ['ʲə', 'jə'], ['ʲ', ''],
  ['ɚ', 'əɹ'],
  ['r', 'ɹ'],
  ['x', 'k'], ['ç', 'k'],
  ['ɬ', 'l'],
  ['̃', ''],
];

export function toMisaki(ps, british = false) {
  if (british) ps = ps.split('eə').join('ɛː');
  for (const [a, b] of E2M) ps = ps.split(a).join(b);
  ps = ps.replace(/(\S)̩/gu, 'ᵊ$1').replace(/̩/g, '');
  ps = ps.replace(/əl(?=[\s;:,.!?—…"“”()]|$)/gu, 'ᵊl');
  ps = british ? ps.replace(/ɐ(?!n?(?:[\s;:,.!?—…"“”()]|$))/gu, 'ə')
    : ps.replace(/ɐ(?![\s;:,.!?—…"“”()]|$)/gu, 'ə');
  if (british) {
    ps = ps.split('iə').join('ɪə').split('əʊ').join('Q');
    ps = ps.replace(/(^|\s)ðɪ(?=\s|$)/gu, '$1ði');
  } else {
    ps = ps.split('oʊ').join('O')
      .split('ɜːɹ').join('ɜɹ').split('ɜː').join('ɜɹ')
      .split('ɪə').join('iə')
      .split('ː').join('');
  }
  ps = ps.split('o').join('ɔ');
  return ps.split('ɾ').join('T').split('ʔ').join('t');
}