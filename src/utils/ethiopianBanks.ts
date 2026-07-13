export interface EthiopianBank {
  name: string;
  bic: string;
}

export const ETHIOPIAN_BANKS: EthiopianBank[] = [
  // Commercial Banks
  { name: 'Commercial Bank of Ethiopia (CBE)', bic: 'CBETETAA' },
  { name: 'Awash International Bank', bic: 'AWINETAA' },
  { name: 'Dashen Bank', bic: 'DASHETAA' },
  { name: 'Bank of Abyssinia', bic: 'ABYSETAA' },
  { name: 'Wegagen Bank', bic: 'WEGAETAA' },
  { name: 'Nib International Bank', bic: 'NIBIETAA' },
  { name: 'Hibret Bank (United Bank)', bic: 'UNTDETAA' },
  { name: 'Cooperative Bank of Oromia', bic: 'CBORETAA' },
  { name: 'Zemen Bank', bic: 'ZEMEETAA' },
  { name: 'Bunna International Bank', bic: 'BUNAETAA' },
  { name: 'Oromia International Bank', bic: 'ORIRETAA' },
  { name: 'Lion International Bank', bic: 'LIBSETAA' },
  { name: 'Abay Bank', bic: 'ABAYETAA' },
  { name: 'Berhan Bank', bic: 'BERHETAA' },
  { name: 'Addis International Bank', bic: 'ABSCETAA' },
  { name: 'Enat Bank', bic: 'ENATETAA' },
  { name: 'Global Bank Ethiopia (Debub Global)', bic: 'DEGAETAA' },
  { name: 'Amhara Bank', bic: 'AMHRETAA' },
  { name: 'Siinqee Bank', bic: 'SINQETAA' },
  { name: 'Tsedey Bank', bic: 'TSDYETAA' },
  { name: 'Ahadu Bank', bic: 'AHUUETAA' },
  { name: 'Tsehay Bank', bic: 'TSCPETAA' },
  { name: 'Goh Betoch Bank', bic: 'GOBTETAA' },
  { name: 'Hijra Bank', bic: 'HIJRETAA' },
  { name: 'ZamZam Bank', bic: 'ZAMZETAA' },
  { name: 'Gadaa Bank', bic: 'GDAAETAA' },
  { name: 'Rammis Bank', bic: 'RMSIETAA' },
  { name: 'Sidama Bank', bic: 'SDMAETAA' },
  { name: 'Omo Bank', bic: 'OSCOETAA' },
  { name: 'Shabelle Bank', bic: 'SBEEETAA' },

  // State / Central Institutions
  { name: 'National Bank of Ethiopia (NBE)', bic: 'NBETETAA' },
  { name: 'Development Bank of Ethiopia (DBE)', bic: 'DEETETAA' },

  // Mobile Money / Wallets
  { name: 'CBE Birr', bic: 'CBEBETAA' },
  { name: 'Telebirr (Ethio Telecom)', bic: 'TELETETAA' },
  { name: 'Kene (Ray Microfinance)', bic: 'RMFIETA2' },
];
