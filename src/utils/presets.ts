import type { EthioQROptions } from '../lib/EthioQR';

export interface PresetsType {
  name: string;
  description: string;
  options: EthioQROptions;
}

export const QR_PRESETS: PresetsType[] = [
  {
    name: 'CBE Static QR (Standard Shop)',
    description: 'A standard merchant Static QR. Ideal for standard shop checkouts where customer types the amount.',
    options: {
      type: 'Static',
      ipsEtAccount: {
        guid: '581b314e257f41bfbbdc6384daa31d16',
        bic: 'CBETETAA',
        accountNumber: '0000171234567890',
      },
      merchantCategoryCode: '5999',
      merchantName: 'Tewodros Spices & Grains',
      merchantCity: 'ADDIS ABABA',
      currencyCode: '230',
      countryCode: 'ET',
      additionalData: {
        purposeOfTransaction: 'Spices purchase',
      },
    },
  },
  {
    name: 'Awash Bank Dynamic QR (Restaurant POS)',
    description: 'Dynamic QR code preset representing a point-of-sale restaurant payment. Amount is embedded.',
    options: {
      type: 'Dynamic',
      ipsEtAccount: {
        guid: '72b3886f345a49c99bcce384daa41ff5',
        bic: 'AWABETAA',
        accountNumber: '10002345678912',
      },
      merchantCategoryCode: '5812',
      merchantName: 'Habesha Restaurant',
      merchantCity: 'ADDIS ABABA',
      amount: 450.00,
      currencyCode: '230',
      countryCode: 'ET',
      convenienceFee: {
        type: 'percentage',
        percent: '10',
      },
      additionalData: {
        billNumber: 'INV-2024-001',
        purposeOfTransaction: 'Food & Beverage',
        storeLabel: 'Bole Branch',
      },
    },
  },
  {
    name: 'Utility Bill Payment (Due Date & Penalty)',
    description: 'Utility water bill with embedded payment amount, due date, and dynamic penalty amounts.',
    options: {
      type: 'Dynamic',
      ipsEtAccount: {
        guid: 'a12bc34de56f7890abcdef1234567890',
        bic: 'CBETETAA',
        accountNumber: '0171928374928374',
      },
      merchantCategoryCode: '4900',
      merchantName: 'Addis Ababa Water',
      merchantCity: 'ADDIS ABABA',
      amount: 350.00,
      currencyCode: '230',
      countryCode: 'ET',
      additionalData: {
        billNumber: 'UTIL-2024-88821',
        purposeOfTransaction: 'Water Bill',
        dueDate: '30112024',
        amountAfterDueDate: '385.00',
      },
    },
  },
  {
    name: 'Request-To-Pay (RTP) with End-to-End ID',
    description: 'Request-to-Pay dynamic QR containing a standard 35-character transaction End-To-End ID.',
    options: {
      type: 'Dynamic',
      ipsEtAccount: {
        guid: '11223344556677889900aabbccddeeff',
        bic: 'AWABETAA',
        accountNumber: '32001928374823',
      },
      merchantCategoryCode: '9311',
      merchantName: 'Addis Revenue Office',
      merchantCity: 'ADDIS ABABA',
      amount: 1200.00,
      currencyCode: '230',
      countryCode: 'ET',
      endToEndId: 'E2E20240427TAXRTP00000000001',
      additionalData: {
        billNumber: 'TAX-2024-00987',
        purposeOfTransaction: 'Tax Payment',
      },
    },
  },
];
