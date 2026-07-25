import React, { useState, useEffect, useRef } from 'react';
import { EthioQR } from './lib/EthioQR';
import type { EthioQROptions, AdditionalData, MerchantLanguageTemplate } from './lib/EthioQR';
import { decodeQRFromFile } from './utils/qrDecoder';
import { ETHIOPIAN_BANKS } from './utils/ethiopianBanks';
import { parseEMVCo } from './utils/emvcoInspector';
import { QR_PRESETS } from './utils/presets';
import {
  Card,
  Alert,
  TextField,
  Label,
  Input,
  TextArea,
  Select,
  ListBox
} from '@heroui/react';
import {
  QrCode,
  Upload,
  RefreshCw,
  Download,
  Copy,
  Check,
  Plus,
  Trash2,
  Info,
  Layers,
  ArrowRight,
  Sparkles,
  FileText,
  Smartphone,
  Tag,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  BookOpen
} from 'lucide-react';

const DEFAULT_OPTIONS: EthioQROptions = {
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
};

function App() {
  // Form options state
  const [options, setOptions] = useState<EthioQROptions>({ ...DEFAULT_OPTIONS });

  // UI state
  const [activeTab, setActiveTab] = useState<'create' | 'presets'>('create');
  const [rawPayloadInput, setRawPayloadInput] = useState('');
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [decodeSuccess, setDecodeSuccess] = useState(false);
  const [qrBase64, setQrBase64] = useState<string>('');
  const [qrPayload, setQrPayload] = useState<string>('');
  const [crcValid, setCrcValid] = useState<boolean>(true);
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate QR on options change
  useEffect(() => {
    const generateQR = async () => {
      try {
        setGenerationError(null);
        // Prepare options object, ensuring we clean up empty values
        const cleanOpts: EthioQROptions = {
          type: options.type,
          ipsEtAccount: {
            guid: options.ipsEtAccount.guid.trim(),
            bic: options.ipsEtAccount.bic.trim(),
            accountNumber: options.ipsEtAccount.accountNumber.trim(),
          },
          merchantCategoryCode: options.merchantCategoryCode.trim(),
          merchantName: options.merchantName.trim(),
          merchantCity: options.merchantCity.trim(),
          currencyCode: options.currencyCode?.trim() || '230',
          countryCode: options.countryCode?.trim() || 'ET',
        };

        if (options.type === 'Dynamic' && options.amount !== undefined && options.amount !== '') {
          cleanOpts.amount = options.amount;
        }

        // Convenience Fee
        if (options.convenienceFee) {
          cleanOpts.convenienceFee = options.convenienceFee;
        }

        // Additional Data
        if (options.additionalData) {
          const ad: AdditionalData = {};
          let hasVal = false;
          Object.entries(options.additionalData).forEach(([k, v]) => {
            if (v !== undefined && v !== '') {
              (ad as any)[k] = v;
              hasVal = true;
            }
          });
          if (hasVal) {
            cleanOpts.additionalData = ad;
          }
        }

        // Language Template
        if (options.languageTemplate) {
          const lt: MerchantLanguageTemplate = {
            languagePreference: options.languageTemplate.languagePreference.trim(),
            alternateMerchantName: options.languageTemplate.alternateMerchantName.trim(),
          };
          if (options.languageTemplate.alternateMerchantCity) {
            lt.alternateMerchantCity = options.languageTemplate.alternateMerchantCity.trim();
          }
          if (lt.languagePreference && lt.alternateMerchantName) {
            cleanOpts.languageTemplate = lt;
          }
        }

        // Transaction Context
        if (options.transactionContext && options.transactionContext.trim() !== '') {
          cleanOpts.transactionContext = options.transactionContext.trim();
        }

        // Scheme Info
        if (options.endToEndId && options.endToEndId.trim() !== '') {
          cleanOpts.endToEndId = options.endToEndId.trim();
        }
        if (options.transactionTypeCode && options.transactionTypeCode.trim() !== '') {
          cleanOpts.transactionTypeCode = options.transactionTypeCode.trim();
        }

        const result = await EthioQR.generate(cleanOpts);
        setQrBase64(result.base64);
        setQrPayload(result.payload);
        setCrcValid(true);
      } catch (err: any) {
        setGenerationError(err.message || 'Error generating QR Code');
      }
    };

    generateQR();
  }, [options]);

  // Decode file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDecodeError(null);
    setDecodeSuccess(false);

    const result = await decodeQRFromFile(file);
    if (result.success && result.payload) {
      handleDecodePayload(result.payload);
    } else {
      setDecodeError(result.error || 'Could not read QR code from image.');
    }
  };

  // Decode raw payload string
  const handleRawPayloadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawPayloadInput.trim()) return;
    handleDecodePayload(rawPayloadInput.trim());
  };

  // Process decoded payload
  const handleDecodePayload = (payloadStr: string) => {
    try {
      setDecodeError(null);
      const decoded = EthioQR.decode(payloadStr);

      // Convert to state type safely
      const decodedOptions: EthioQROptions = {
        type: decoded.options.type,
        ipsEtAccount: {
          guid: decoded.options.ipsEtAccount.guid,
          bic: decoded.options.ipsEtAccount.bic,
          accountNumber: decoded.options.ipsEtAccount.accountNumber,
        },
        merchantCategoryCode: decoded.options.merchantCategoryCode,
        merchantName: decoded.options.merchantName,
        merchantCity: decoded.options.merchantCity,
        currencyCode: decoded.options.currencyCode || '230',
        countryCode: decoded.options.countryCode || 'ET',
        amount: decoded.options.amount,
        convenienceFee: decoded.options.convenienceFee,
        additionalData: decoded.options.additionalData,
        languageTemplate: decoded.options.languageTemplate,
        transactionContext: decoded.options.transactionContext,
        endToEndId: decoded.options.endToEndId,
        transactionTypeCode: decoded.options.transactionTypeCode,
      };

      setOptions(decodedOptions);
      setQrPayload(payloadStr);
      setCrcValid(decoded.crcValid);
      setDecodeSuccess(true);
      setRawPayloadInput('');
      setTimeout(() => setDecodeSuccess(false), 4000);
    } catch (err: any) {
      setDecodeError(err.message || 'Malformed EMVCo payload string.');
    }
  };

  // Load Preset
  const handleLoadPreset = (presetOpts: EthioQROptions) => {
    setOptions(JSON.parse(JSON.stringify(presetOpts)));
    setActiveTab('create');
  };

  // Copy raw payload
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  // Update specific nested values helper
  const updateAccount = (key: string, value: string) => {
    setOptions((prev) => ({
      ...prev,
      ipsEtAccount: {
        ...prev.ipsEtAccount,
        [key]: value,
      },
    }));
  };

  const updateAdditionalData = (key: string, value: string) => {
    setOptions((prev) => {
      const existing = prev.additionalData || {};
      return {
        ...prev,
        additionalData: {
          ...existing,
          [key]: value,
        },
      };
    });
  };

  const updateLanguageTemplate = (key: string, value: string) => {
    setOptions((prev) => {
      const existing = prev.languageTemplate || { languagePreference: 'AM', alternateMerchantName: '' };
      return {
        ...prev,
        languageTemplate: {
          ...existing,
          [key]: value,
        },
      };
    });
  };

  const handleConvenienceFeeChange = (type: 'none' | 'prompt' | 'fixed' | 'percentage', value?: string) => {
    setOptions((prev) => {
      if (type === 'none') {
        const { convenienceFee: _, ...rest } = prev;
        return rest as EthioQROptions;
      }
      if (type === 'prompt') {
        return { ...prev, convenienceFee: { type: 'prompt' } };
      }
      if (type === 'fixed') {
        return { ...prev, convenienceFee: { type: 'fixed', amount: value || '10' } };
      }
      if (type === 'percentage') {
        return { ...prev, convenienceFee: { type: 'percentage', percent: value || '5' } };
      }
      return prev;
    });
  };

  // Remove elements helper
  const removeConvenienceFee = () => {
    setOptions((prev) => {
      const { convenienceFee: _, ...rest } = prev;
      return rest as EthioQROptions;
    });
  };

  const removeAdditionalData = () => {
    setOptions((prev) => {
      const { additionalData: _, ...rest } = prev;
      return rest as EthioQROptions;
    });
  };

  const removeLanguageTemplate = () => {
    setOptions((prev) => {
      const { languageTemplate: _, ...rest } = prev;
      return rest as EthioQROptions;
    });
  };

  const parsedTags = parseEMVCo(qrPayload);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-900 bg-slate-900 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-600/30 text-white">
              <QrCode className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                EthioQR Professional
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                NBE / EthSwitch Interoperable Payment QR Decoder & Builder
              </p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-1 rounded-xl flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border focus:outline-none ${
                activeTab === 'create'
                  ? 'text-white bg-slate-800 border-slate-700 shadow-inner'
                  : 'text-slate-400 hover:text-white border-transparent'
              }`}
            >
              Decoder & Generator Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer border focus:outline-none ${
                activeTab === 'presets'
                  ? 'text-white bg-slate-800 border-slate-700 shadow-inner'
                  : 'text-slate-400 hover:text-white border-transparent'
              }`}
            >
              Interactive Presets
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {/* Panel for Decoder & Generator Dashboard */}
        {activeTab === 'create' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 outline-none">
            {/* Left Column: Input Form, Decoder & Preset Quick select */}
            <div className="lg:col-span-7 space-y-6">

              {/* Decode Box */}
              <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center gap-2 mb-1">
                  <Upload className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-base font-bold text-slate-200">Import / Decode Existing EthioQR</h2>
                </div>
                <p className="text-xs text-slate-400 mb-4">
                  Upload a payment QR image, or paste an EMVCo payload string to extract merchant credentials, payments, and extra tags instantly.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* File Upload Box */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-800 hover:border-indigo-500/50 bg-slate-950/50 rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[110px]"
                  >
                    <Upload className="w-6 h-6 text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-300">Upload QR Image</span>
                    <span className="text-[10px] text-slate-500 mt-1">PNG, JPG, WebP</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>

                  {/* Raw Payload Input Box */}
                  <form onSubmit={handleRawPayloadSubmit} className="flex flex-col gap-2">
                    <TextField className="flex-grow">
                      <Label className="hidden">Raw payload</Label>
                      <TextArea
                        value={rawPayloadInput}
                        onChange={(e) => setRawPayloadInput(e.target.value)}
                        placeholder="Paste raw EMVCo payload (e.g. 00020101021128520032...)"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-[11px] font-mono focus:outline-none focus:border-indigo-500 resize-none min-h-[80px]"
                      />
                    </TextField>
                    <button
                      type="submit"
                      disabled={!rawPayloadInput.trim()}
                      className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Decode String</span>
                    </button>
                  </form>
                </div>

                {decodeError && (
                  <Alert status="danger" className="mt-3 p-3 bg-red-950/20 border border-red-500/30 text-red-400 rounded-xl">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                      <div className="flex-1">
                        <div className="font-bold text-xs">Decoding Error</div>
                        <div className="text-xs mt-0.5 text-red-400/95">{decodeError}</div>
                      </div>
                    </div>
                  </Alert>
                )}

                {decodeSuccess && (
                  <Alert status="success" className="mt-3 p-3 bg-emerald-950/20 border border-emerald-500/30 text-emerald-400 rounded-xl">
                    <div className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
                      <div className="flex-1">
                        <div className="font-bold text-xs">Success</div>
                        <div className="text-xs mt-0.5 text-emerald-400/95">
                          QR successfully decoded! You can now edit the credentials below.
                        </div>
                      </div>
                    </div>
                  </Alert>
                )}
              </Card>

              {/* Edit Options Form */}
              <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <QrCode className="w-5 h-5" />
                    <h2 className="text-base font-bold text-slate-200">QR Credentials & Metadata</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOptions({ ...DEFAULT_OPTIONS })}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition cursor-pointer bg-transparent border-none p-0 focus:outline-none"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Form</span>
                  </button>
                </div>

                <div className="space-y-5">
                  {/* QR Type Selection */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setOptions((prev) => ({ ...prev, type: 'Static' }))}
                      className={`p-3 rounded-xl border transition-all flex flex-col gap-1 text-left h-auto items-start cursor-pointer focus:outline-none ${
                        options.type === 'Static'
                          ? 'border-indigo-500 bg-indigo-500/5 text-white'
                          : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-black">Static QR Code</span>
                      <span className="text-[10px] leading-tight text-slate-400 font-medium normal-case mt-1">
                        Reusable merchant QR code where the customer enters their own payment amount.
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOptions((prev) => ({ ...prev, type: 'Dynamic', amount: prev.amount || '100' }))}
                      className={`p-3 rounded-xl border transition-all flex flex-col gap-1 text-left h-auto items-start cursor-pointer focus:outline-none ${
                        options.type === 'Dynamic'
                          ? 'border-indigo-500 bg-indigo-500/5 text-white'
                          : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xs font-black">Dynamic QR Code</span>
                      <span className="text-[10px] leading-tight text-slate-400 font-medium normal-case mt-1">
                        One-time checkout QR code with payment amount embedded directly inside.
                      </span>
                    </button>
                  </div>

                  {/* Section 1: Creditor Account (Tag 28) */}
                  <div className="space-y-3.5 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                        <Layers className="w-4 h-4 text-indigo-400" />
                        <span>Tag 28: IPS Merchant Bank Account Info</span>
                      </div>
                    </div>

                    {/* Bank Select Helper with HeroUI v3 compound Select component */}
                    <div className="w-full">
                      <Select
                        value={ETHIOPIAN_BANKS.find(b => b.bic === options.ipsEtAccount.bic)?.bic || ''}
                        onChange={(val) => {
                          if (val) {
                            const bank = ETHIOPIAN_BANKS.find(b => b.bic === val);
                            if (bank) {
                              updateAccount('bic', bank.bic);
                            }
                          }
                        }}
                        placeholder="Choose Ethiopian Bank / Wallet"
                        className="w-full"
                      >
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Quick Bank Setup (Prefills BIC)
                        </Label>
                        <Select.Trigger className="w-full flex justify-between items-center p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer">
                          <Select.Value />
                          <Select.Indicator />
                        </Select.Trigger>
                        <Select.Popover className="bg-slate-900 border border-slate-800 rounded-lg shadow-xl text-xs text-slate-200 p-1 max-h-60 overflow-y-auto z-50">
                          <ListBox className="outline-none space-y-0.5">
                            {ETHIOPIAN_BANKS.map(bank => (
                              <ListBox.Item
                                key={bank.bic}
                                id={bank.bic}
                                textValue={bank.name}
                                className="flex justify-between items-center p-2 hover:bg-slate-800 rounded cursor-pointer outline-none text-slate-300 hover:text-white data-[selected=true]:bg-indigo-600/30 data-[selected=true]:text-white"
                              >
                                <span>{bank.name}</span>
                                <ListBox.ItemIndicator />
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Bank BIC (8 or 11 chars)
                        </Label>
                        <Input
                          type="text"
                          value={options.ipsEtAccount.bic}
                          onChange={(e) => updateAccount('bic', e.target.value)}
                          placeholder="e.g. CBETETAA"
                          maxLength={11}
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>

                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Account Number
                        </Label>
                        <Input
                          type="text"
                          value={options.ipsEtAccount.accountNumber}
                          onChange={(e) => updateAccount('accountNumber', e.target.value)}
                          placeholder="e.g. 1000123456789"
                          maxLength={24}
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>

                      <div className="md:col-span-2">
                        <TextField className="space-y-1">
                          <div className="flex items-center justify-between">
                            <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              GUID Identifier (32 Hex Chars)
                            </Label>
                            <button
                              type="button"
                              onClick={() => updateAccount('guid', '581b314e257f41bfbbdc6384daa31d16')}
                              className="text-[9px] text-indigo-400 hover:underline cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                            >
                              Use default Guid
                            </button>
                          </div>
                          <Input
                            type="text"
                            value={options.ipsEtAccount.guid}
                            onChange={(e) => updateAccount('guid', e.target.value)}
                            placeholder="e.g. 581b314e257f41bfbbdc6384daa31d16"
                            maxLength={32}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Merchant Metadata */}
                  <div className="space-y-3.5 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                      <Smartphone className="w-4 h-4 text-indigo-400" />
                      <span>Merchant Details</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Merchant Name (Max 25 chars)
                        </Label>
                        <Input
                          type="text"
                          value={options.merchantName}
                          onChange={(e) => setOptions((prev) => ({ ...prev, merchantName: e.target.value }))}
                          placeholder="e.g. Tewodros Shop"
                          maxLength={25}
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>

                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Merchant City (Max 15 chars)
                        </Label>
                        <Input
                          type="text"
                          value={options.merchantCity}
                          onChange={(e) => setOptions((prev) => ({ ...prev, merchantCity: e.target.value }))}
                          placeholder="e.g. ADDIS ABABA"
                          maxLength={15}
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>

                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Category Code (MCC Tag 52)
                        </Label>
                        <Input
                          type="text"
                          value={options.merchantCategoryCode}
                          onChange={(e) => setOptions((prev) => ({ ...prev, merchantCategoryCode: e.target.value }))}
                          placeholder="e.g. 5999"
                          maxLength={4}
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>

                      {options.type === 'Dynamic' && (
                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                            <DollarSign className="w-3 h-3" />
                            <span>Amount (ETB - Birr)</span>
                          </Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={options.amount !== undefined ? options.amount : ''}
                            onChange={(e) => setOptions((prev) => ({ ...prev, amount: e.target.value }))}
                            placeholder="e.g. 450.00"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      )}
                    </div>
                  </div>

                  {/* Section 3: Optional Convenience Fees */}
                  <div className="space-y-3 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-indigo-400" />
                        <span>Convenience Fees / Tip (Tags 55-57)</span>
                      </span>
                      {options.convenienceFee ? (
                        <button
                          type="button"
                          onClick={removeConvenienceFee}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                        >
                          <Trash2 className="w-3 h-3" /> Disable
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConvenienceFeeChange('prompt')}
                          className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                        >
                          <Plus className="w-3 h-3" /> Add convenience fee
                        </button>
                      )}
                    </div>

                    {options.convenienceFee && (
                      <div className="space-y-3 pt-1">
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => handleConvenienceFeeChange('prompt')}
                            className={`py-2 px-2.5 rounded-lg border text-center text-xs font-semibold cursor-pointer focus:outline-none ${
                              options.convenienceFee.type === 'prompt'
                                ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            User Prompt
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConvenienceFeeChange('fixed', '10')}
                            className={`py-2 px-2.5 rounded-lg border text-center text-xs font-semibold cursor-pointer focus:outline-none ${
                              options.convenienceFee.type === 'fixed'
                                ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            Fixed Value
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConvenienceFeeChange('percentage', '5')}
                            className={`py-2 px-2.5 rounded-lg border text-center text-xs font-semibold cursor-pointer focus:outline-none ${
                              options.convenienceFee.type === 'percentage'
                                ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            Percentage
                          </button>
                        </div>

                        {options.convenienceFee.type === 'fixed' && (
                          <TextField className="space-y-1">
                            <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              Fixed convenience amount (Birr)
                            </Label>
                            <Input
                              type="text"
                              value={(options.convenienceFee as any).amount || ''}
                              onChange={(e) => handleConvenienceFeeChange('fixed', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        )}

                        {options.convenienceFee.type === 'percentage' && (
                          <TextField className="space-y-1">
                            <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              Percentage Tip value (e.g. 5 = 5%)
                            </Label>
                            <Input
                              type="text"
                              value={(options.convenienceFee as any).percent || ''}
                              onChange={(e) => handleConvenienceFeeChange('percentage', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Section 4: Optional Additional Data (Tag 62) */}
                  <div className="space-y-3 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-indigo-400" />
                        <span>Additional Metadata / Invoicing (Tag 62)</span>
                      </span>
                      {options.additionalData ? (
                        <button
                          type="button"
                          onClick={removeAdditionalData}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                        >
                          <Trash2 className="w-3 h-3" /> Disable
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateAdditionalData('purposeOfTransaction', 'Payment')}
                          className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                        >
                          <Plus className="w-3 h-3" /> Enable Tag 62
                        </button>
                      )}
                    </div>

                    {options.additionalData && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Purpose of transaction
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.purposeOfTransaction || ''}
                            onChange={(e) => updateAdditionalData('purposeOfTransaction', e.target.value)}
                            placeholder="Mandatory per EthSwitch"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Mobile / Phone Number (e.g. For Mobile Top-Up)
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.mobileNumber || ''}
                            onChange={(e) => updateAdditionalData('mobileNumber', e.target.value)}
                            placeholder="e.g. 0911234567"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Bill / Invoice number
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.billNumber || ''}
                            onChange={(e) => updateAdditionalData('billNumber', e.target.value)}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Store / Branch label
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.storeLabel || ''}
                            onChange={(e) => updateAdditionalData('storeLabel', e.target.value)}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Due Date (DDMMYYYY)
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.dueDate || ''}
                            onChange={(e) => updateAdditionalData('dueDate', e.target.value)}
                            placeholder="e.g. 31122024"
                            maxLength={8}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Amount after due date
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.amountAfterDueDate || ''}
                            onChange={(e) => updateAdditionalData('amountAfterDueDate', e.target.value)}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Terminal / POS ID
                          </Label>
                          <Input
                            type="text"
                            value={options.additionalData.terminalLabel || ''}
                            onChange={(e) => updateAdditionalData('terminalLabel', e.target.value)}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>
                    )}
                  </div>

                  {/* Section 5: Language Template (Tag 64 - e.g. Amharic) */}
                  <div className="space-y-3 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-indigo-400" />
                        <span>Alternate Language / Amharic (Tag 64)</span>
                      </span>
                      {options.languageTemplate ? (
                        <button
                          type="button"
                          onClick={removeLanguageTemplate}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                        >
                          <Trash2 className="w-3 h-3" /> Disable
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateLanguageTemplate('alternateMerchantName', 'ቴዎድሮስ')}
                          className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0 normal-case font-medium focus:outline-none"
                        >
                          <Plus className="w-3 h-3" /> Add Amharic Alternate
                        </button>
                      )}
                    </div>

                    {options.languageTemplate && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Lang preference (defaults to AM)
                          </Label>
                          <Input
                            type="text"
                            value={options.languageTemplate.languagePreference}
                            onChange={(e) => updateLanguageTemplate('languagePreference', e.target.value)}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Alternate Merchant Name (Amharic)
                          </Label>
                          <Input
                            type="text"
                            value={options.languageTemplate.alternateMerchantName}
                            onChange={(e) => updateLanguageTemplate('alternateMerchantName', e.target.value)}
                            placeholder="e.g. ቴዎድሮስ ሱፐርማርኬት"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>
                    )}
                  </div>

                  {/* Section 6: Standard Spec / RTP Parameters */}
                  <div className="space-y-3 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                      <Info className="w-4 h-4 text-indigo-400" />
                      <span>RTP / Transaction Context</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="md:col-span-2">
                        <TextField className="space-y-1">
                          <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            End-to-End Transaction ID (Tag 84)
                          </Label>
                          <Input
                            type="text"
                            value={options.endToEndId || ''}
                            onChange={(e) => setOptions((prev) => ({ ...prev, endToEndId: e.target.value }))}
                            placeholder="e.g. E2E20240427TAXRTP00000000001"
                            maxLength={35}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>

                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Transaction Context (Tag 80)
                        </Label>
                        <Input
                          type="text"
                          value={options.transactionContext || ''}
                          onChange={(e) => setOptions((prev) => ({ ...prev, transactionContext: e.target.value }))}
                          placeholder="Free text - Max 50 chars"
                          maxLength={50}
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>

                      <TextField className="space-y-1">
                        <Label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Transaction Type Code (TTC Tag 85)
                        </Label>
                        <Input
                          type="text"
                          value={options.transactionTypeCode || ''}
                          onChange={(e) => setOptions((prev) => ({ ...prev, transactionTypeCode: e.target.value }))}
                          placeholder="e.g. TTC value"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </TextField>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right Column: QR Generator Live Preview & Tag Inspector */}
            <div className="lg:col-span-5 space-y-6">

              {/* Live Preview Card */}
              <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
                <div className="text-center border-b border-slate-800 pb-4 flex flex-col items-center">
                  <h2 className="text-base font-bold text-slate-200">Payment QR Code Preview</h2>
                  <p className="text-[10px] text-slate-400 mt-1">Generated dynamically from standard EMVCo rules</p>
                </div>

                <div className="space-y-5">
                  {generationError ? (
                    <Alert status="danger" className="p-4 bg-red-950/40 border border-red-500/30 text-red-400 rounded-xl text-xs text-center">
                      <div className="flex flex-col gap-2 items-center">
                        <AlertTriangle className="w-8 h-8 text-red-500" />
                        <div className="font-bold">Generation Failed</div>
                        <div>{generationError}</div>
                      </div>
                    </Alert>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-slate-800 max-w-[260px] mx-auto shadow-inner relative group">
                      {qrBase64 ? (
                        <img src={qrBase64} alt="EthioQR Payload Code" className="w-full aspect-square" />
                      ) : (
                        <div className="w-[200px] h-[200px] bg-slate-900 rounded-lg flex items-center justify-center text-slate-500 text-xs">
                          Loading...
                        </div>
                      )}

                      {/* Visual Badge representing Dynamic/Static POI status */}
                      <div className="absolute top-2 right-2 flex gap-1">
                        <span className={`px-2 py-0.5 text-[8px] uppercase font-black tracking-wider rounded-md text-white shadow-md ${
                          options.type === 'Dynamic' ? 'bg-emerald-600' : 'bg-indigo-600'
                        }`}>
                          POI {options.type === 'Dynamic' ? '12' : '11'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Info parameters overview */}
                  <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 font-medium">Merchant Account Name:</span>
                      <span className="text-white font-bold max-w-[150px] truncate">{options.merchantName}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 font-medium">Creditor Bank BIC:</span>
                      <span className="text-indigo-400 font-mono font-bold">{options.ipsEtAccount.bic || 'Not set'}</span>
                    </div>
                    {options.type === 'Dynamic' && options.amount && (
                      <div className="flex justify-between items-center text-xs pt-1.5 border-t border-slate-900">
                        <span className="text-slate-400 font-medium">Embedded Amount:</span>
                        <span className="text-emerald-400 font-black text-sm">{options.amount} ETB (Birr)</span>
                      </div>
                    )}

                    {/* CRC Integrity Badge */}
                    <div className="flex justify-between items-center text-xs pt-1.5 border-t border-slate-900">
                      <span className="text-slate-400 font-medium">Payload Integrity (CRC):</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        crcValid ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'
                      }`}>
                        {crcValid ? 'Validated' : 'Corrupted / Missing'}
                      </span>
                    </div>
                  </div>

                  {/* Download and Share Controls */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(qrPayload)}
                      className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none"
                    >
                      {copiedPayload ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedPayload ? 'Copied' : 'Copy Payload'}</span>
                    </button>

                    <a
                      href={qrBase64}
                      download={`ethio_qr_${options.merchantName.toLowerCase().replace(/\s+/g, '_') || 'payment'}.png`}
                      className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white text-center rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/10"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download QR</span>
                    </a>
                  </div>

                  {/* Payload Accordion Box */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Raw EMVCo Payload
                    </label>
                    <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl relative group">
                      <pre className="text-[10px] font-mono break-all whitespace-pre-wrap leading-normal text-indigo-300 max-h-[80px] overflow-y-auto">
                        {qrPayload}
                      </pre>
                    </div>
                  </div>

                  {/* EMVCo Tag Inspector table inside right column */}
                  <div className="border-t border-slate-800 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300">EMVCo Payload TLV Tag Inspector</span>
                      <span className="text-[10px] text-slate-500 font-mono">Total {parsedTags.length} tags</span>
                    </div>

                    <div className="max-h-[300px] overflow-y-auto space-y-2.5 pr-1 text-[11px]">
                      {parsedTags.map((tag) => (
                        <div key={tag.tag} className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/60 space-y-1.5">
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="font-mono bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded text-[10px] font-bold border border-indigo-500/20">
                              Tag {tag.tag}
                            </span>
                            <span className="font-bold text-slate-300 flex-1 truncate text-right">
                              {tag.name}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                            <span>Length: {tag.length} chars</span>
                            <span className="truncate text-slate-400 max-w-[200px]" title={tag.value}>
                              {tag.value}
                            </span>
                          </div>

                          {/* Nested Sub-Tags Rendering */}
                          {tag.subTags && tag.subTags.length > 0 && (
                            <div className="mt-2 pl-3 border-l-2 border-slate-800 space-y-1.5">
                              {tag.subTags.map((sub) => (
                                <div key={sub.tag} className="flex items-center justify-between bg-slate-900/30 p-1.5 rounded text-[10px]">
                                  <span className="font-mono text-indigo-400 font-bold bg-slate-950 px-1 py-0.5 rounded">
                                    {sub.tag}
                                  </span>
                                  <span className="text-slate-400 flex-1 ml-1.5 truncate text-[9px]">
                                    {sub.name}
                                  </span>
                                  <span className="font-mono text-white max-w-[120px] truncate">
                                    {sub.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Panel for Interactive Presets */}
        {activeTab === 'presets' && (
          <div className="space-y-6 outline-none animate-fade-in">
            <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center gap-2.5 mb-1 p-0">
                <Sparkles className="w-6 h-6 text-indigo-400 animate-bounce" />
                <h2 className="text-xl font-bold text-slate-200">Standard Ethiopian Payment QR Presets</h2>
              </div>
              <p className="text-slate-400 text-sm max-w-3xl mb-6 normal-case font-medium">
                EthioQR is compliant with the National Bank of Ethiopia (NBE) and EthSwitch interoperable P2M standards.
                Select one of the validated EMVCo-compliant templates below to inspect, customize, or regenerate instantly.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {QR_PRESETS.map((preset) => (
                  <div
                    key={preset.name}
                    className="flex flex-col justify-between border border-slate-800 bg-slate-950/80 hover:border-slate-700 rounded-xl p-5 transition-all group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                          preset.options.type === 'Dynamic'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}>
                          {preset.options.type} QR
                        </span>
                        <span className="text-xs text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 font-mono">
                          Tag 01: {preset.options.type === 'Dynamic' ? '12' : '11'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors">
                        {preset.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed font-medium">
                        {preset.description}
                      </p>

                      {/* Presets Spec Overview */}
                      <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400 border-t border-slate-900 pt-3">
                        <div>
                          <span className="text-slate-500 block">Merchant:</span>
                          <span className="text-white truncate block">{preset.options.merchantName}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Bank BIC:</span>
                          <span className="text-white block">{preset.options.ipsEtAccount.bic}</span>
                        </div>
                        {preset.options.amount !== undefined && (
                          <div className="col-span-2">
                            <span className="text-slate-500">Amount: </span>
                            <span className="text-emerald-400 font-bold">{preset.options.amount} ETB</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-900/60 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(preset.options)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition shadow-md shadow-indigo-600/10 cursor-pointer focus:outline-none"
                      >
                        <span>Load and Edit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2025 National Bank of Ethiopia Compliant Interoperable QR (EthioQR). Created under MIT license.</p>
          <div className="flex gap-4">
            <span className="text-indigo-400 hover:underline cursor-pointer">Security Standards</span>
            <span>•</span>
            <span className="text-indigo-400 hover:underline cursor-pointer">EthSwitch Docs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
