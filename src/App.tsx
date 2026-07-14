import React, { useState, useEffect, useRef } from 'react';
import { EthioQR } from './lib/EthioQR';
import type { EthioQROptions, AdditionalData, MerchantLanguageTemplate } from './lib/EthioQR';
import { decodeQRFromFile } from './utils/qrDecoder';
import { ETHIOPIAN_BANKS } from './utils/ethiopianBanks';
import { parseEMVCo } from './utils/emvcoInspector';
import { QR_PRESETS } from './utils/presets';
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
import {
  Tabs,
  TabList,
  Tab,
  Input,
  TextArea,
  Button,
  Card,
  CardHeader,
  CardContent
} from '@heroui/react';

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
        const next = { ...prev };
        delete next.convenienceFee;
        return next;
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
      const next = { ...prev };
      delete next.convenienceFee;
      return next;
    });
  };

  const removeAdditionalData = () => {
    setOptions((prev) => {
      const next = { ...prev };
      delete next.additionalData;
      return next;
    });
  };

  const removeLanguageTemplate = () => {
    setOptions((prev) => {
      const next = { ...prev };
      delete next.languageTemplate;
      return next;
    });
  };

  const parsedTags = parseEMVCo(qrPayload);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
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

          <div className="flex items-center gap-2">
            <Tabs
              selectedKey={activeTab}
              onSelectionChange={(key) => setActiveTab(key as 'create' | 'presets')}
              aria-label="Navigation Options"
              variant="primary"
            >
              <TabList className="flex gap-2">
                <Tab id="create" className="px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer data-[selected]:bg-indigo-600 data-[selected]:text-white text-slate-400 hover:text-white transition">
                  Decoder & Generator Dashboard
                </Tab>
                <Tab id="presets" className="px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer data-[selected]:bg-indigo-600 data-[selected]:text-white text-slate-400 hover:text-white transition">
                  Interactive Presets
                </Tab>
              </TabList>
            </Tabs>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {activeTab === 'presets' ? (
          /* Presets View */
          <div className="lg:col-span-12 space-y-6">
            <Card className="bg-slate-900 border border-slate-800 p-2 shadow-xl">
              <CardHeader className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-2.5 text-indigo-400">
                  <Sparkles className="w-6 h-6" />
                  <h2 className="text-xl font-bold">Standard Ethiopian payment QR Presets</h2>
                </div>
                <p className="text-slate-400 text-sm max-w-3xl mt-1">
                  EthioQR is compliant with the National Bank of Ethiopia (NBE) and EthSwitch interoperable P2M standards.
                  Select one of the validated EMVCo-compliant templates below to inspect, customize, or regenerate instantly.
                </p>
              </CardHeader>
              <CardContent className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {QR_PRESETS.map((preset) => (
                    <Card
                      key={preset.name}
                      className="border border-slate-800 bg-slate-950/80 hover:border-slate-700 transition-all group"
                    >
                      <CardContent className="p-5 flex flex-col justify-between">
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
                          <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                            {preset.description}
                          </p>

                          {/* Presets Spec Overview */}
                          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400 border-t border-slate-900/60 pt-3">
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
                          <Button
                            size="sm"
                            variant="primary"
                            onPress={() => handleLoadPreset(preset.options)}
                            className="font-bold shadow-md shadow-indigo-600/10 flex items-center gap-1.5"
                          >
                            Load and Edit
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Decoder & Generator Dashboard View */
          <>
            {/* Left Column: Input Form, Decoder & Preset Quick select */}
            <div className="lg:col-span-7 space-y-6">

              {/* Decode Box */}
              <Card className="bg-slate-900 border border-slate-800 shadow-xl">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3 text-indigo-400">
                    <Upload className="w-5 h-5" />
                    <h2 className="text-base font-bold">Import / Decode Existing EthioQR</h2>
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
                      <Upload className="w-6 h-6 text-slate-400 mb-2 group-hover:text-indigo-400" />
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
                      <TextArea
                        value={rawPayloadInput}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRawPayloadInput(e.target.value)}
                        placeholder="Paste raw EMVCo payload (e.g. 00020101021128520032...)"
                        variant="primary"
                        className="font-mono text-[11px] w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500 resize-none min-h-[75px]"
                        aria-label="Raw EMVCo Payload"
                      />
                      <Button
                        type="submit"
                        isDisabled={!rawPayloadInput.trim()}
                        variant="primary"
                        size="sm"
                        className="w-full font-bold flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Decode String
                      </Button>
                    </form>
                  </div>

                  {decodeError && (
                    <div className="mt-3 p-2.5 bg-red-950/50 border border-red-500/30 text-red-400 rounded-xl text-xs flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>{decodeError}</span>
                    </div>
                  )}

                  {decodeSuccess && (
                    <div className="mt-3 p-2.5 bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs flex items-center gap-2">
                      <Check className="w-4 h-4 flex-shrink-0" />
                      <span>QR successfully decoded! You can now edit the credentials below.</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Edit Options Form */}
              <Card className="bg-slate-900 border border-slate-800 shadow-xl">
                <CardHeader className="flex items-center justify-between border-b border-slate-800 pb-3 px-5 pt-5">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <QrCode className="w-5 h-5" />
                    <h2 className="text-base font-bold">QR Credentials & Metadata</h2>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() => setOptions({ ...DEFAULT_OPTIONS })}
                    className="text-xs text-slate-400 hover:text-white font-bold flex items-center gap-1 transition p-0 min-w-0 h-auto"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Form
                  </Button>
                </CardHeader>
                <CardContent className="space-y-5 p-5">

                {/* QR Type Selection */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, type: 'Static' }))}
                    className={`p-3 rounded-xl border transition-all flex flex-col gap-1 text-left ${
                      options.type === 'Static'
                        ? 'border-indigo-500 bg-indigo-500/5 text-white'
                        : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-xs font-black">Static QR Code</span>
                    <span className="text-[10px] leading-tight text-slate-400">
                      Reusable merchant QR code where the customer enters their own payment amount.
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, type: 'Dynamic', amount: prev.amount || '100' }))}
                    className={`p-3 rounded-xl border transition-all flex flex-col gap-1 text-left ${
                      options.type === 'Dynamic'
                        ? 'border-indigo-500 bg-indigo-500/5 text-white'
                        : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-xs font-black">Dynamic QR Code</span>
                    <span className="text-[10px] leading-tight text-slate-400">
                      One-time checkout QR code with payment amount embedded directly inside.
                    </span>
                  </button>
                </div>

                {/* Section 1: Creditor Account (Tag 28) */}
                <div className="space-y-4 bg-slate-950/30 p-4 rounded-xl border border-slate-800/60">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      <span>Tag 28: IPS Merchant Bank Account Info</span>
                    </div>
                  </div>

                  {/* Bank Select Helper */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Quick Bank Setup (Prefills BIC)
                    </label>
                    <select
                      value={ETHIOPIAN_BANKS.find(b => b.bic === options.ipsEtAccount.bic)?.bic || ''}
                      onChange={(e) => {
                        const bank = ETHIOPIAN_BANKS.find(b => b.bic === e.target.value);
                        if (bank) {
                          updateAccount('bic', bank.bic);
                        }
                      }}
                      className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">-- Choose Ethiopian Bank / Wallet --</option>
                      {ETHIOPIAN_BANKS.map(bank => (
                        <option key={bank.bic} value={bank.bic}>
                          {bank.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Bank BIC (8 or 11 chars)
                      </span>
                      <Input
                        type="text"
                        value={options.ipsEtAccount.bic}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAccount('bic', e.target.value)}
                        placeholder="e.g. CBETETAA"
                        maxLength={11}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Account Number
                      </span>
                      <Input
                        type="text"
                        value={options.ipsEtAccount.accountNumber}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAccount('accountNumber', e.target.value)}
                        placeholder="e.g. 1000123456789"
                        maxLength={24}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="md:col-span-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">GUID Identifier (32 Hex Chars)</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-[10px] text-indigo-400 p-0 min-w-0 h-auto font-bold flex items-center"
                          onPress={() => updateAccount('guid', '581b314e257f41bfbbdc6384daa31d16')}
                        >
                          Use default Guid
                        </Button>
                      </div>
                      <Input
                        type="text"
                        value={options.ipsEtAccount.guid}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAccount('guid', e.target.value)}
                        placeholder="e.g. 581b314e257f41bfbbdc6384daa31d16"
                        maxLength={32}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        aria-label="GUID Identifier"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Merchant Metadata */}
                <div className="space-y-4 bg-slate-950/30 p-4 rounded-xl border border-slate-800/60">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                    <Smartphone className="w-4 h-4 text-indigo-400" />
                    <span>Merchant Details</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Merchant Name (Max 25 chars)
                      </span>
                      <Input
                        type="text"
                        value={options.merchantName}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, merchantName: e.target.value }))}
                        placeholder="e.g. Tewodros Shop"
                        maxLength={25}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Merchant City (Max 15 chars)
                      </span>
                      <Input
                        type="text"
                        value={options.merchantCity}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, merchantCity: e.target.value }))}
                        placeholder="e.g. ADDIS ABABA"
                        maxLength={15}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Category Code (MCC Tag 52)
                      </span>
                      <Input
                        type="text"
                        value={options.merchantCategoryCode}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, merchantCategoryCode: e.target.value }))}
                        placeholder="e.g. 5999"
                        maxLength={4}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    {options.type === 'Dynamic' && (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 text-emerald-400">
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>Amount (ETB - Birr)</span>
                        </span>
                        <Input
                          type="number"
                          step="0.01"
                          value={options.amount !== undefined ? String(options.amount) : ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, amount: e.target.value }))}
                          placeholder="e.g. 450.00"
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Optional Convenience Fees */}
                <div className="space-y-4 bg-slate-950/30 p-4 rounded-xl border border-slate-800/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Tag className="w-4 h-4 text-indigo-400" />
                      <span>Convenience Fees / Tip (Tags 55-57)</span>
                    </span>
                    {options.convenienceFee ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={removeConvenienceFee}
                        className="text-[10px] text-danger p-0 min-w-0 h-auto font-bold flex items-center gap-0.5 hover:text-danger"
                      >
                        <Trash2 className="w-3 h-3" /> Disable
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={() => handleConvenienceFeeChange('prompt')}
                        className="text-[10px] text-primary p-0 min-w-0 h-auto font-bold flex items-center gap-0.5 hover:text-primary"
                      >
                        <Plus className="w-3 h-3" /> Add convenience fee
                      </Button>
                    )}
                  </div>

                  {options.convenienceFee && (
                    <div className="space-y-4 pt-1">
                      <div className="grid grid-cols-3 gap-2">
                        <Button
                          size="sm"
                          variant={options.convenienceFee.type === 'prompt' ? 'primary' : 'outline'}
                          onPress={() => handleConvenienceFeeChange('prompt')}
                          className="font-bold"
                        >
                          User Prompt
                        </Button>
                        <Button
                          size="sm"
                          variant={options.convenienceFee.type === 'fixed' ? 'primary' : 'outline'}
                          onPress={() => handleConvenienceFeeChange('fixed', '10')}
                          className="font-bold"
                        >
                          Fixed Value
                        </Button>
                        <Button
                          size="sm"
                          variant={options.convenienceFee.type === 'percentage' ? 'primary' : 'outline'}
                          onPress={() => handleConvenienceFeeChange('percentage', '5')}
                          className="font-bold"
                        >
                          Percentage
                        </Button>
                      </div>

                      {options.convenienceFee.type === 'fixed' && (
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Fixed convenience amount (Birr)
                          </span>
                          <Input
                            type="text"
                            value={(options.convenienceFee as any).amount || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleConvenienceFeeChange('fixed', e.target.value)}
                            variant="primary"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}

                      {options.convenienceFee.type === 'percentage' && (
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Percentage Tip value (e.g. 5 = 5%)
                          </span>
                          <Input
                            type="text"
                            value={(options.convenienceFee as any).percent || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleConvenienceFeeChange('percentage', e.target.value)}
                            variant="primary"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 4: Optional Additional Data (Tag 62) */}
                <div className="space-y-4 bg-slate-950/30 p-4 rounded-xl border border-slate-800/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-indigo-400" />
                      <span>Additional Metadata / Invoicing (Tag 62)</span>
                    </span>
                    {options.additionalData ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={removeAdditionalData}
                        className="text-[10px] text-danger p-0 min-w-0 h-auto font-bold flex items-center gap-0.5 hover:text-danger"
                      >
                        <Trash2 className="w-3 h-3" /> Disable
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={() => updateAdditionalData('purposeOfTransaction', 'Payment')}
                        className="text-[10px] text-primary p-0 min-w-0 h-auto font-bold flex items-center gap-0.5 hover:text-primary"
                      >
                        <Plus className="w-3 h-3" /> Enable Tag 62
                      </Button>
                    )}
                  </div>

                  {options.additionalData && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Purpose of transaction
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.purposeOfTransaction || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('purposeOfTransaction', e.target.value)}
                          placeholder="Mandatory per EthSwitch"
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Mobile / Phone Number
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.mobileNumber || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('mobileNumber', e.target.value)}
                          placeholder="e.g. 0911234567"
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Bill / Invoice number
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.billNumber || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('billNumber', e.target.value)}
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Store / Branch label
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.storeLabel || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('storeLabel', e.target.value)}
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Due Date (DDMMYYYY)
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.dueDate || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('dueDate', e.target.value)}
                          placeholder="e.g. 31122024"
                          maxLength={8}
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Amount after due date
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.amountAfterDueDate || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('amountAfterDueDate', e.target.value)}
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Terminal / POS ID
                        </span>
                        <Input
                          type="text"
                          value={options.additionalData.terminalLabel || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('terminalLabel', e.target.value)}
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 5: Language Template (Tag 64 - e.g. Amharic) */}
                <div className="space-y-4 bg-slate-950/30 p-4 rounded-xl border border-slate-800/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-indigo-400" />
                      <span>Alternate Language / Amharic (Tag 64)</span>
                    </span>
                    {options.languageTemplate ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={removeLanguageTemplate}
                        className="text-[10px] text-danger p-0 min-w-0 h-auto font-bold flex items-center gap-0.5 hover:text-danger"
                      >
                        <Trash2 className="w-3 h-3" /> Disable
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onPress={() => updateLanguageTemplate('alternateMerchantName', 'ቴዎድሮስ')}
                        className="text-[10px] text-primary p-0 min-w-0 h-auto font-bold flex items-center gap-0.5 hover:text-primary"
                      >
                        <Plus className="w-3 h-3" /> Add Amharic Alternate
                      </Button>
                    )}
                  </div>

                  {options.languageTemplate && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Lang preference (defaults to AM)
                        </span>
                        <Input
                          type="text"
                          value={options.languageTemplate.languagePreference}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateLanguageTemplate('languagePreference', e.target.value)}
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-bold text-slate-200"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Alternate Merchant Name (Amharic)
                        </span>
                        <Input
                          type="text"
                          value={options.languageTemplate.alternateMerchantName}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateLanguageTemplate('alternateMerchantName', e.target.value)}
                          placeholder="e.g. ቴዎድሮስ ሱፐርማርኬት"
                          variant="primary"
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 6: Standard Spec / RTP Parameters */}
                <div className="space-y-4 bg-slate-950/30 p-4 rounded-xl border border-slate-800/60">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                    <Info className="w-4 h-4 text-indigo-400" />
                    <span>RTP / Transaction Context</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2 flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        End-to-End Transaction ID (Tag 84)
                      </span>
                      <Input
                        type="text"
                        value={options.endToEndId || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, endToEndId: e.target.value }))}
                        placeholder="e.g. E2E20240427TAXRTP00000000001"
                        maxLength={35}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Transaction Context (Tag 80)
                      </span>
                      <Input
                        type="text"
                        value={options.transactionContext || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, transactionContext: e.target.value }))}
                        placeholder="Free text - Max 50 chars"
                        maxLength={50}
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Transaction Type Code (TTC Tag 85)
                      </span>
                      <Input
                        type="text"
                        value={options.transactionTypeCode || ''}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, transactionTypeCode: e.target.value }))}
                        placeholder="e.g. TTC value"
                        variant="primary"
                        className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>

                </CardContent>
              </Card>
            </div>

            {/* Right Column: QR Generator Live Preview & Tag Inspector */}
            <div className="lg:col-span-5 space-y-6">

              {/* Live Preview Card */}
              <Card className="bg-slate-900 border border-slate-800 shadow-xl sticky top-24">
                <CardHeader className="flex flex-col items-center justify-center border-b border-slate-800 pb-4 pt-5 px-5">
                  <h2 className="text-base font-bold text-slate-200">Payment QR Code Preview</h2>
                  <p className="text-[10px] text-slate-400 mt-1">Generated dynamically from standard EMVCo rules</p>
                </CardHeader>
                <CardContent className="space-y-5 p-5">

                {generationError ? (
                  <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-400 rounded-xl text-xs space-y-2 text-center">
                    <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
                    <p className="font-bold">Generation Failed</p>
                    <p>{generationError}</p>
                  </div>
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
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => copyToClipboard(qrPayload)}
                    className="font-bold text-white border-slate-800 hover:bg-slate-800 flex items-center justify-center gap-1.5"
                  >
                    {copiedPayload ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copiedPayload ? 'Copied' : 'Copy Payload'}
                  </Button>

                  <a
                    href={qrBase64}
                    download={`ethio_qr_${options.merchantName.toLowerCase().replace(/\s+/g, '_') || 'payment'}.png`}
                    className="w-full block"
                  >
                    <Button
                      size="sm"
                      variant="primary"
                      className="w-full font-bold shadow-md shadow-indigo-600/10 flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-4 h-4" />
                      Download QR
                    </Button>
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

                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 mt-12 text-center text-xs text-slate-500">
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
