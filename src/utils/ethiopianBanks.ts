export interface EthiopianBank {
  name: string;
  bic: string;
}

export const ETHIOPIAN_BANKS: EthiopianBank[] = [
  { name: 'Commercial Bank of Ethiopia (CBE)', bic: 'CBETETAA' },
  { name: 'Awash Bank', bic: 'AWABETAA' },
  { name: 'Dashen Bank', bic: 'DASHETAA' },
  { name: 'Abyssinia Bank', bic: 'ABYSETAA' },
  { name: 'Nib International Bank', bic: 'NIBIETAA' },
  { name: 'United Bank (Hibret)', bic: 'UNIBETAA' },
  { name: 'Wegagen Bank', bic: 'WEGAETAA' },
  { name: 'Zemen Bank', bic: 'ZEMEETAA' },
  { name: 'Cooperative Bank of Oromia', bic: 'CBOOETAA' },
  { name: 'Bunna International Bank', bic: 'BUNNETAA' },
  { name: 'Oromia International Bank', bic: 'ORIBETAA' },
  { name: 'Lion International Bank', bic: 'LIONETAA' },
  { name: 'CBE Birr', bic: 'CBEBETAA' },
  { name: 'Telebirr (Ethio Telecom)', bic: 'TELETETAA' },
];
