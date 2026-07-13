export interface EMVCoTag {
  tag: string;
  name: string;
  length: number;
  value: string;
  subTags?: EMVCoTag[];
}

export function parseEMVCo(payload: string): EMVCoTag[] {
  const tags: EMVCoTag[] = [];
  let index = 0;

  // Map of basic tags
  const TAG_NAMES: Record<string, string> = {
    '00': 'Payload Format Indicator (PFI)',
    '01': 'Point of Initiation (POI)',
    '28': 'IPS ET Merchant Account Info (Domestic Scheme)',
    '52': 'Merchant Category Code (MCC)',
    '53': 'Transaction Currency Code (defaults to 230 for ETB)',
    '54': 'Transaction Amount',
    '55': 'Convenience Fee Indicator',
    '56': 'Fixed Convenience Fee Value',
    '57': 'Percentage Convenience Fee Value',
    '58': 'Country Code (defaults to ET)',
    '59': 'Merchant Name',
    '60': 'Merchant City',
    '62': 'Additional Data Fields (Tag 62)',
    '63': 'CRC Checksum Value',
    '64': 'Merchant Language Template',
    '80': 'Transaction Context / Description',
    '84': 'RTP Dynamic QR End-to-End ID',
    '85': 'Transaction Type Code (TTC)',
  };

  const SUB_TAG_NAMES_28: Record<string, string> = {
    '00': 'GUID (Domestic Scheme UUID)',
    '01': 'Creditor Institution BIC (Bank code)',
    '02': 'Merchant Account / IBAN',
  };

  const SUB_TAG_NAMES_62: Record<string, string> = {
    '01': 'Bill / Invoice Number',
    '02': 'Mobile Top-Up Number',
    '03': 'Store Label / Branch Name',
    '04': 'Loyalty Card Number',
    '05': 'Reference Label (Reconciliation ID)',
    '06': 'Customer Label (Subscriber ID)',
    '07': 'Terminal Label (Till / Counter ID)',
    '08': 'Purpose of Transaction',
    '09': 'Additional Customer Data Flags',
    '10': 'Merchant Tax ID',
    '11': 'Merchant Channel (3 chars)',
    '50': 'Due Date (DDMMYYYY)',
    '51': 'Amount After Due Date',
  };

  const SUB_TAG_NAMES_64: Record<string, string> = {
    '00': 'Language Preference (e.g. AM)',
    '01': 'Alternate Merchant Name',
    '02': 'Alternate Merchant City',
  };

  while (index < payload.length) {
    if (index + 4 > payload.length) break;
    const tag = payload.slice(index, index + 2);
    const lengthStr = payload.slice(index + 2, index + 4);
    const length = parseInt(lengthStr, 10);
    if (isNaN(length)) break;

    index += 4;
    const value = payload.slice(index, index + length);
    index += length;

    const name = TAG_NAMES[tag] || `Custom / Unknown Tag ${tag}`;
    const emvTag: EMVCoTag = { tag, name, length, value };

    // Handle nested tags
    if (tag === '28') {
      emvTag.subTags = parseSubTags(value, SUB_TAG_NAMES_28);
    } else if (tag === '62') {
      emvTag.subTags = parseSubTags(value, SUB_TAG_NAMES_62);
    } else if (tag === '64') {
      emvTag.subTags = parseSubTags(value, SUB_TAG_NAMES_64);
    }

    tags.push(emvTag);
  }

  return tags;
}

function parseSubTags(subPayload: string, nameMap: Record<string, string>): EMVCoTag[] {
  const subTags: EMVCoTag[] = [];
  let index = 0;
  while (index < subPayload.length) {
    if (index + 4 > subPayload.length) break;
    const tag = subPayload.slice(index, index + 2);
    const lengthStr = subPayload.slice(index + 2, index + 4);
    const length = parseInt(lengthStr, 10);
    if (isNaN(length)) break;

    index += 4;
    const value = subPayload.slice(index, index + length);
    index += length;

    const name = nameMap[tag] || `Subtag ${tag}`;
    subTags.push({ tag, name, length, value });
  }
  return subTags;
}
