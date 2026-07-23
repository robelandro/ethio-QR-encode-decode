import React, { useState, useEffect, useRef } from 'react';
import { EthioQR } from './lib/EthioQR';
import type { EthioQROptions, AdditionalData, MerchantLanguageTemplate } from './lib/EthioQR';
import { decodeQRFromFile } from './utils/qrDecoder';
import { ETHIOPIAN_BANKS } from './utils/ethiopianBanks';
import { parseEMVCo } from './utils/emvcoInspector';
import { QR_PRESETS } from './utils/presets';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  TextField,
  Input,
  TextArea,
  Select,
  SelectTrigger,
  SelectValue,
  SelectPopover,
  ListBox,
  ListBoxItem,
  Alert,
  AlertTitle,
  AlertDescription,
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
        const { convenienceFee: _convenienceFee, ...rest } = prev;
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
      const { convenienceFee: _convenienceFee, ...rest } = prev;
      return rest as EthioQROptions;
    });
  };

  const removeAdditionalData = () => {
    setOptions((prev) => {
      const { additionalData: _additionalData, ...rest } = prev;
      return rest as EthioQROptions;
    });
  };

  const removeLanguageTemplate = () => {
    setOptions((prev) => {
      const { languageTemplate: _languageTemplate, ...rest } = prev;
      return rest as EthioQROptions;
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
        </div>
      </header>

      {/* Main Container with Tabs */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        <Tabs selectedKey={activeTab} onSelectionChange={(key) => setActiveTab(key as 'create' | 'presets')} className="w-full">
          <TabList aria-label="Views Selector" className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Tab
              id="create"
              className="px-4 py-2 text-sm font-semibold rounded-lg transition-all text-slate-400 hover:text-white data-[selected=true]:bg-slate-800 data-[selected=true]:text-white data-[selected=true]:border data-[selected=true]:border-slate-700 data-[selected=true]:shadow-inner cursor-pointer"
            >
              Decoder & Generator Dashboard
            </Tab>
            <Tab
              id="presets"
              className="px-4 py-2 text-sm font-semibold rounded-lg transition-all text-slate-400 hover:text-white data-[selected=true]:bg-slate-800 data-[selected=true]:text-white data-[selected=true]:border data-[selected=true]:border-slate-700 data-[selected=true]:shadow-inner cursor-pointer"
            >
              Interactive Presets
            </Tab>
          </TabList>

          <TabPanel id="presets" className="space-y-6 mt-6">
            {/* Presets View */}
            <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <CardHeader className="flex items-center gap-2.5 mb-4 text-indigo-400 p-0 bg-transparent">
                <Sparkles className="w-6 h-6" />
                <CardTitle className="text-xl font-bold text-white">Standard Ethiopian payment QR Presets</CardTitle>
              </CardHeader>
              <CardContent className="p-0 bg-transparent mt-2">
                <p className="text-slate-400 text-sm max-w-3xl mb-6">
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
                        <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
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
                        <Button
                          variant="primary"
                          onPress={() => handleLoadPreset(preset.options)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition shadow-md shadow-indigo-600/10 cursor-pointer"
                        >
                          <span>Load and Edit</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabPanel>

          <TabPanel id="create" className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
            {/* Left Column: Input Form, Decoder & Preset Quick select */}
            <div className="lg:col-span-7 space-y-6">

              {/* Decode Box */}
              <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <CardHeader className="flex items-center gap-2 mb-3 text-indigo-400 p-0 bg-transparent">
                  <Upload className="w-5 h-5" />
                  <CardTitle className="text-base font-bold text-white">Import / Decode Existing EthioQR</CardTitle>
                </CardHeader>
                <CardContent className="p-0 bg-transparent mt-3">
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
                      <TextField className="w-full">
                        <TextArea
                          value={rawPayloadInput}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRawPayloadInput(e.target.value)}
                          placeholder="Paste raw EMVCo payload (e.g. 00020101021128520032...)"
                          className="flex-1 w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-[11px] font-mono focus:outline-none focus:border-indigo-500 resize-none min-h-[80px]"
                        />
                      </TextField>
                      <Button
                        type="submit"
                        isDisabled={!rawPayloadInput.trim()}
                        variant="primary"
                        className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Decode String</span>
                      </Button>
                    </form>
                  </div>

                  {decodeError && (
                    <div className="mt-3">
                      <Alert status="danger" aria-label="Error Decode Alert">
                        <AlertTitle>Decoding Failed</AlertTitle>
                        <AlertDescription>{decodeError}</AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {decodeSuccess && (
                    <div className="mt-3">
                      <Alert status="success" aria-label="Success Decode Alert">
                        <AlertTitle>Success</AlertTitle>
                        <AlertDescription>QR successfully decoded! You can now edit the credentials below.</AlertDescription>
                      </Alert>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Edit Options Form */}
              <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
                <CardHeader className="flex items-center justify-between border-b border-slate-800 pb-3 p-0 bg-transparent">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <QrCode className="w-5 h-5" />
                    <CardTitle className="text-base font-bold text-white">QR Credentials & Metadata</CardTitle>
                  </div>
                  <Button
                    variant="secondary"
                    onPress={() => setOptions({ ...DEFAULT_OPTIONS })}
                    className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition bg-transparent p-0 border-0 hover:bg-transparent cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Form</span>
                  </Button>
                </CardHeader>

                <CardContent className="p-0 bg-transparent mt-4 space-y-5">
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
                  <div className="space-y-3.5 bg-slate-950/30 p-3 rounded-xl border border-slate-800/60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                        <Layers className="w-4 h-4 text-indigo-400" />
                        <span>Tag 28: IPS Merchant Bank Account Info</span>
                      </div>
                    </div>

                    {/* Bank Select Helper */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Quick Bank Setup (Prefills BIC)
                      </label>
                      <Select
                        selectedKey={ETHIOPIAN_BANKS.find(b => b.bic === options.ipsEtAccount.bic)?.bic || ''}
                        onSelectionChange={(key) => {
                          const bank = ETHIOPIAN_BANKS.find(b => b.bic === key);
                          if (bank) {
                            updateAccount('bic', bank.bic);
                          }
                        }}
                      >
                        <SelectTrigger className="w-full flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectPopover className="bg-slate-900 border border-slate-800 rounded-lg shadow-xl max-w-sm">
                          <ListBox aria-label="Ethiopian Banks" className="max-h-60 overflow-y-auto p-1 bg-slate-900 text-slate-300">
                            {ETHIOPIAN_BANKS.map(bank => (
                              <ListBoxItem key={bank.bic} id={bank.bic} className="p-2 text-xs hover:bg-indigo-600 hover:text-white rounded cursor-pointer transition">
                                {bank.name}
                              </ListBoxItem>
                            ))}
                          </ListBox>
                        </SelectPopover>
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Bank BIC (8 or 11 chars)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.ipsEtAccount.bic}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAccount('bic', e.target.value)}
                            placeholder="e.g. CBETETAA"
                            maxLength={11}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Account Number
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.ipsEtAccount.accountNumber}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAccount('accountNumber', e.target.value)}
                            placeholder="e.g. 1000123456789"
                            maxLength={24}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                          <span>GUID Identifier (32 Hex Chars)</span>
                          <Button
                            variant="secondary"
                            onPress={() => updateAccount('guid', '581b314e257f41bfbbdc6384daa31d16')}
                            className="text-[9px] text-indigo-400 hover:underline bg-transparent p-0 border-0 h-auto cursor-pointer"
                          >
                            <span>Use default Guid</span>
                          </Button>
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.ipsEtAccount.guid}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAccount('guid', e.target.value)}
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
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Merchant Name (Max 25 chars)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.merchantName}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, merchantName: e.target.value }))}
                            placeholder="e.g. Tewodros Shop"
                            maxLength={25}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Merchant City (Max 15 chars)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.merchantCity}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, merchantCity: e.target.value }))}
                            placeholder="e.g. ADDIS ABABA"
                            maxLength={15}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Category Code (MCC Tag 52)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.merchantCategoryCode}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, merchantCategoryCode: e.target.value }))}
                            placeholder="e.g. 5999"
                            maxLength={4}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>

                      {options.type === 'Dynamic' && (
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1 text-emerald-400">
                            <DollarSign className="w-3 h-3" />
                            <span>Amount (ETB - Birr)</span>
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="number"
                              step="0.01"
                              value={options.amount !== undefined ? options.amount : ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, amount: e.target.value }))}
                              placeholder="e.g. 450.00"
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>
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
                        <Button
                          variant="secondary"
                          onPress={removeConvenienceFee}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-0.5 bg-transparent p-0 border-0 h-auto cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Disable</span>
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          onPress={() => handleConvenienceFeeChange('prompt')}
                          className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 bg-transparent p-0 border-0 h-auto cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add convenience fee</span>
                        </Button>
                      )}
                    </div>

                    {options.convenienceFee && (
                      <div className="space-y-3 pt-1">
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            variant="secondary"
                            onPress={() => handleConvenienceFeeChange('prompt')}
                            className={`py-2 px-2.5 rounded-lg border text-center text-xs font-semibold cursor-pointer ${
                              options.convenienceFee.type === 'prompt'
                                ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>User Prompt</span>
                          </Button>
                          <Button
                            variant="secondary"
                            onPress={() => handleConvenienceFeeChange('fixed', '10')}
                            className={`py-2 px-2.5 rounded-lg border text-center text-xs font-semibold cursor-pointer ${
                              options.convenienceFee.type === 'fixed'
                                ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>Fixed Value</span>
                          </Button>
                          <Button
                            variant="secondary"
                            onPress={() => handleConvenienceFeeChange('percentage', '5')}
                            className={`py-2 px-2.5 rounded-lg border text-center text-xs font-semibold cursor-pointer ${
                              options.convenienceFee.type === 'percentage'
                                ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>Percentage</span>
                          </Button>
                        </div>

                        {options.convenienceFee.type === 'fixed' && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              Fixed convenience amount (Birr)
                            </label>
                            <TextField className="w-full">
                              <Input
                                type="text"
                                value={(options.convenienceFee as any).amount || ''}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleConvenienceFeeChange('fixed', e.target.value)}
                                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                              />
                            </TextField>
                          </div>
                        )}

                        {options.convenienceFee.type === 'percentage' && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              Percentage Tip value (e.g. 5 = 5%)
                            </label>
                            <TextField className="w-full">
                              <Input
                                type="text"
                                value={(options.convenienceFee as any).percent || ''}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleConvenienceFeeChange('percentage', e.target.value)}
                                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                              />
                            </TextField>
                          </div>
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
                        <Button
                          variant="secondary"
                          onPress={removeAdditionalData}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-0.5 bg-transparent p-0 border-0 h-auto cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Disable</span>
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          onPress={() => updateAdditionalData('purposeOfTransaction', 'Payment')}
                          className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 bg-transparent p-0 border-0 h-auto cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Enable Tag 62</span>
                        </Button>
                      )}
                    </div>

                    {options.additionalData && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Purpose of transaction
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.purposeOfTransaction || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('purposeOfTransaction', e.target.value)}
                              placeholder="Mandatory per EthSwitch"
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Mobile / Phone Number (e.g. For Mobile Top-Up)
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.mobileNumber || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('mobileNumber', e.target.value)}
                              placeholder="e.g. 0911234567"
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Bill / Invoice number
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.billNumber || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('billNumber', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Store / Branch label
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.storeLabel || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('storeLabel', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Due Date (DDMMYYYY)
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.dueDate || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('dueDate', e.target.value)}
                              placeholder="e.g. 31122024"
                              maxLength={8}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Amount after due date
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.amountAfterDueDate || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('amountAfterDueDate', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Terminal / POS ID
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.additionalData.terminalLabel || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateAdditionalData('terminalLabel', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>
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
                        <Button
                          variant="secondary"
                          onPress={removeLanguageTemplate}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-0.5 bg-transparent p-0 border-0 h-auto cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Disable</span>
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          onPress={() => updateLanguageTemplate('alternateMerchantName', 'ቴዎድሮስ')}
                          className="text-[10px] text-indigo-400 hover:underline flex items-center gap-0.5 bg-transparent p-0 border-0 h-auto cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Amharic Alternate</span>
                        </Button>
                      )}
                    </div>

                    {options.languageTemplate && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Lang preference (defaults to AM)
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.languageTemplate.languagePreference}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateLanguageTemplate('languagePreference', e.target.value)}
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Alternate Merchant Name (Amharic)
                          </label>
                          <TextField className="w-full">
                            <Input
                              type="text"
                              value={options.languageTemplate.alternateMerchantName}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateLanguageTemplate('alternateMerchantName', e.target.value)}
                              placeholder="e.g. ቴዎድሮስ ሱፐርማርኬት"
                              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </TextField>
                        </div>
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
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          End-to-End Transaction ID (Tag 84)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.endToEndId || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, endToEndId: e.target.value }))}
                            placeholder="e.g. E2E20240427TAXRTP00000000001"
                            maxLength={35}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Transaction Context (Tag 80)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.transactionContext || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, transactionContext: e.target.value }))}
                            placeholder="Free text - Max 50 chars"
                            maxLength={50}
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Transaction Type Code (TTC Tag 85)
                        </label>
                        <TextField className="w-full">
                          <Input
                            type="text"
                            value={options.transactionTypeCode || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setOptions((prev) => ({ ...prev, transactionTypeCode: e.target.value }))}
                            placeholder="e.g. TTC value"
                            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </TextField>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: QR Generator Live Preview & Tag Inspector */}
            <div className="lg:col-span-5 space-y-6">

              {/* Live Preview Card */}
              <Card className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl sticky top-24 space-y-5">
                <CardHeader className="text-center border-b border-slate-800 pb-4 p-0 bg-transparent flex flex-col items-center">
                  <CardTitle className="text-base font-bold text-slate-200">Payment QR Code Preview</CardTitle>
                  <p className="text-[10px] text-slate-400 mt-1">Generated dynamically from standard EMVCo rules</p>
                </CardHeader>

                <CardContent className="p-0 bg-transparent space-y-5">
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
                      variant="secondary"
                      onPress={() => copyToClipboard(qrPayload)}
                      className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedPayload ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedPayload ? 'Copied' : 'Copy Payload'}</span>
                    </Button>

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
                </CardContent>
              </Card>
            </div>
          </TabPanel>
        </Tabs>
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
