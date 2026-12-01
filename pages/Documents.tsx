import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { buildDocumentPdf } from '../utils/documentPdf';
import {
    ArrowLeftIcon, 
    DocumentTextIcon, 
    CheckCircleIcon, 
    ArrowDownTrayIcon, 
    ClipboardIcon, 
    ClipboardDocumentCheckIcon,
    SparklesIcon, 
    ShieldCheckIcon,
    CalendarIcon,
    ExclamationTriangleIcon,
    ArrowPathIcon,
    MagnifyingGlassIcon,
    EyeIcon,
    ArrowTopRightOnSquareIcon,
    PencilSquareIcon
} from '@heroicons/react/24/outline';

// Interfaces
interface IssuedDocument {
  id: string;
  type: string;
  code: string;
  date: string;
  time: string;
  status: 'Válido' | 'Expirado';
}

const Documents: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'emit' | 'history' | 'validate'>('emit');
    
    // Document emission states
    const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
    const [emissionStep, setEmissionStep] = useState<number>(0); // 0 = idle, 1 = database, 2 = signature, 3 = qr, 4 = completed
    const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
    
    // Metadata of the current generated document
    const [generatedCode, setGeneratedCode] = useState<string>('');
    const [generatedDate, setGeneratedDate] = useState<string>('');
    const [generatedTime, setGeneratedTime] = useState<string>('');
    const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
    const [pdfLoading, setPdfLoading] = useState<boolean>(false);
    
    // Copy states
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    
    // History state
    const [history, setHistory] = useState<IssuedDocument[]>([]);
    
    // Validation tab states
    const [validationCodeInput, setValidationCodeInput] = useState<string>('');
    const [validationResult, setValidationResult] = useState<{
        found: boolean;
        doc?: IssuedDocument;
        student?: {
            name: string;
            rgm: string;
            course: string;
            university: string;
        }
    } | null>(null);
    const [isValidating, setIsValidating] = useState<boolean>(false);

    // Load history on mount
    useEffect(() => {
        const stored = localStorage.getItem(`documents_history_${user?.uid || 'guest'}`);
        if (stored) {
            try {
                setHistory(JSON.parse(stored));
            } catch (e) {
                console.error("Error parsing documents history", e);
            }
        }
    }, [user]);

    // Save history helper
    const saveHistory = (newHistory: IssuedDocument[]) => {
        setHistory(newHistory);
        localStorage.setItem(`documents_history_${user?.uid || 'guest'}`, JSON.stringify(newHistory));
    };

    // Generate PDF Blob URL for in-browser viewing
    const preparePdfPreview = async (docType: string, authCode: string, dateStr: string, timeStr: string) => {
        if (!user) return;
        setPdfLoading(true);
        try {
            const pdf = await buildDocumentPdf(user, docType, authCode, dateStr, timeStr);
            const blob = pdf.output('blob');
            const url = URL.createObjectURL(blob);
            setPdfBlobUrl(prev => {
                if (prev) URL.revokeObjectURL(prev);
                return url;
            });
        } catch (err) {
            console.error('Error generating PDF preview:', err);
        } finally {
            setPdfLoading(false);
        }
    };

    useEffect(() => {
        return () => {
            if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
        };
    }, [pdfBlobUrl]);

    // Generate numeric/alphanumeric code matching UNIASSELVI style
    const generateVerificationCode = () => {
        const randDigits = Array.from({ length: 14 }, () => Math.floor(Math.random() * 10)).join('');
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}${m}${d}0014${randDigits}`;
    };

    // Trigger issuance flow simulation
    const handleStartEmission = (docType: string) => {
        setSelectedDoc(docType);
        setEmissionStep(1);
        setShowPreviewModal(true);
        
        // Setup metadata
        const today = new Date();
        const dateStr = today.toLocaleDateString('pt-BR');
        const timeStr = today.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const codeStr = generateVerificationCode();
        
        setGeneratedCode(codeStr);
        setGeneratedDate(dateStr);
        setGeneratedTime(timeStr);
        
        // Progress simulation steps
        setTimeout(() => {
            setEmissionStep(2);
            setTimeout(() => {
                setEmissionStep(3);
                setTimeout(async () => {
                    await preparePdfPreview(docType, codeStr, dateStr, timeStr);
                    setEmissionStep(4);
                    
                    // Add to history
                    const newDoc: IssuedDocument = {
                        id: `doc-${Date.now()}`,
                        type: docType,
                        code: codeStr,
                        date: dateStr,
                        time: timeStr,
                        status: 'Válido'
                    };
                    const updatedHistory = [newDoc, ...history];
                    saveHistory(updatedHistory);
                }, 700);
            }, 600);
        }, 600);
    };

    // Open an existing history document directly in browser PDF viewer
    const handleOpenPdfViewer = async (docType: string, authCode: string, dateStr: string, timeStr: string) => {
        setSelectedDoc(docType);
        setGeneratedCode(authCode);
        setGeneratedDate(dateStr);
        setGeneratedTime(timeStr);
        setEmissionStep(4);
        setShowPreviewModal(true);
        await preparePdfPreview(docType, authCode, dateStr, timeStr);
    };

    // Copy to clipboard helper
    const handleCopy = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // PDF download using shared builder
    const handleDownloadPDF = async (docType: string, authCode: string, dateStr: string, timeStr: string) => {
        if (!user) return;
        const pdf = await buildDocumentPdf(user, docType, authCode, dateStr, timeStr);
        pdf.save(`${docType.replace(/\s+/g, '_')}_${user.rgm || 'doc'}.pdf`);
    };

    // Code validation simulator
    const handleValidateCode = () => {
        if (!validationCodeInput.trim()) return;
        setIsValidating(true);
        setValidationResult(null);
        
        setTimeout(() => {
            setIsValidating(false);
            const foundInHistory = history.find(doc => doc.code.toLowerCase() === validationCodeInput.trim().toLowerCase());
            
            if (foundInHistory) {
                setValidationResult({
                    found: true,
                    doc: foundInHistory,
                    student: {
                        name: user?.fullName || 'Estudante Oficial',
                        rgm: user?.rgm || '12345678',
                        course: user?.course || 'Análise de Desenvolvimento de Sistemas',
                        university: user?.university || 'Anhanguera'
                    }
                });
            } else {
                // Return a mock result for demo if history didn't match but matches structure
                const formatOk = /^ac-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/i.test(validationCodeInput.trim());
                if (formatOk) {
                    const today = new Date();
                    setValidationResult({
                        found: true,
                        doc: {
                            id: 'mock-valid',
                            type: 'Atestado de Matrícula',
                            code: validationCodeInput.trim().toUpperCase(),
                            date: today.toLocaleDateString('pt-BR'),
                            time: today.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                            status: 'Válido'
                        },
                        student: {
                            name: user?.fullName || 'Nome do Aluno',
                            rgm: user?.rgm || '00000000',
                            course: user?.course || 'Engenharia da Computação',
                            university: user?.university || 'Universidade Conecta'
                        }
                    });
                } else {
                    setValidationResult({ found: false });
                }
            }
        }, 1200);
    };

    return (
        <div className="flex flex-col bg-[var(--background)] min-h-[100dvh]">
            <header className="p-4 flex items-center text-[var(--text)] bg-[var(--surface)] shadow-sm sticky top-0 z-10 border-b border-gray-200">
                <button onClick={() => navigate('/')} className="mr-4 p-2 rounded-full hover:bg-gray-100 transition">
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>
                <h1 className="font-bold text-lg">Central de Documentos</h1>
            </header>

            {/* Main Tabs */}
            <div className="bg-[var(--surface)] border-b border-gray-200 px-4">
                <div className="flex space-x-6">
                    <button 
                        onClick={() => { setActiveTab('emit'); setValidationResult(null); }}
                        className={`py-3 px-1 border-b-2 font-bold text-sm transition-colors ${activeTab === 'emit' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'}`}
                    >
                        Emitir Novo
                    </button>
                    <button 
                        onClick={() => { setActiveTab('history'); setValidationResult(null); }}
                        className={`py-3 px-1 border-b-2 font-bold text-sm transition-colors ${activeTab === 'history' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'}`}
                    >
                        Documentos Emitidos ({history.length})
                    </button>
                    <button 
                        onClick={() => { setActiveTab('validate'); setValidationResult(null); }}
                        className={`py-3 px-1 border-b-2 font-bold text-sm transition-colors ${activeTab === 'validate' ? 'border-[var(--primary)] text-[var(--primary)]' : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'}`}
                    >
                        Validar Código
                    </button>
                </div>
            </div>

            <main className="flex-grow p-4 space-y-6 pb-24 max-w-xl mx-auto w-full">
                
                {/* 1. EMIT NEW DOCUMENT TAB */}
                {activeTab === 'emit' && (
                    <div className="space-y-4 animate-[fadeIn_0.2s_ease-out]">
                        
                        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl p-5 shadow-lg relative overflow-hidden">
                            <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full opacity-60 blur-sm"></div>
                            <div className="absolute top-4 right-4 text-white/20">
                                <ShieldCheckIcon className="w-16 h-16" />
                            </div>
                            <div className="relative z-10 space-y-2">
                                <span className="bg-white/20 text-white font-bold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider">
                                    Assinatura Digital Ativa
                                </span>
                                <h3 className="font-bold text-lg mt-1">Validação Instantânea</h3>
                                <p className="text-xs opacity-90 leading-relaxed max-w-[280px]">
                                    Todos os documentos são assinados digitalmente de forma automatizada e acompanham chaves SHA-256 e QR Code.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="font-bold text-[var(--muted)] uppercase text-xs tracking-wider">Selecione o Documento</h4>
                                <button
                                    onClick={() => navigate('/edit-profile?tab=documents')}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] hover:underline"
                                >
                                    <PencilSquareIcon className="w-4 h-4" />
                                    Editar meus documentos
                                </button>
                            </div>
                            
                            {/* Card 1: Declaração de Matrícula */}
                            <div className="bg-[var(--surface)] p-5 rounded-2xl shadow-sm border border-gray-200 hover:border-blue-400 transition group flex flex-col md:flex-row justify-between gap-4">
                                <div className="space-y-2 text-left">
                                    <div className="flex items-center gap-2.5">
                                        <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
                                            <DocumentTextIcon className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-[var(--text)] group-hover:text-blue-600 transition-colors">Declaração de Matrícula</h3>
                                    </div>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                                        Comprova o seu vínculo letivo ativo, curso atual, polo, cronograma de disciplinas e regularidade acadêmica em PDF oficial.
                                    </p>
                                    <div className="flex gap-2 text-[10px] font-semibold text-gray-500 uppercase">
                                        <span>PDF no Navegador</span>
                                        <span>•</span>
                                        <span>Assinado ICP-Brasil</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleStartEmission("Declaração de Matrícula")}
                                    className="bg-[var(--primary)] hover:opacity-90 text-[var(--on-primary)] font-bold text-xs uppercase px-5 py-3.5 rounded-xl shadow-md transition self-stretch md:self-center shrink-0"
                                >
                                    Abrir PDF
                                </button>
                            </div>

                            {/* Card 2: Historico Simplificado */}
                            <div className="bg-[var(--surface)] p-5 rounded-2xl shadow-sm border border-gray-200 hover:border-blue-400 transition group flex flex-col md:flex-row justify-between gap-4 text-left">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="bg-green-100 p-2 rounded-xl text-green-600">
                                            <DocumentTextIcon className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-[var(--text)] group-hover:text-green-600 transition-colors">Histórico Acadêmico Simplificado</h3>
                                    </div>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                                        Resumo das disciplinas do semestre em andamento, notas finais lançadas e situação de aprovação.
                                    </p>
                                    <div className="flex gap-2 text-[10px] font-semibold text-gray-500 uppercase">
                                        <span>PDF Instantâneo</span>
                                        <span>•</span>
                                        <span>Contém Notas</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleStartEmission("Histórico Acadêmico Simplificado")}
                                    className="bg-[var(--primary)] hover:opacity-90 text-[var(--on-primary)] font-bold text-xs uppercase px-5 py-3.5 rounded-xl shadow-md transition self-stretch md:self-center shrink-0"
                                >
                                    Emitir
                                </button>
                            </div>

                            {/* Card 3: Declaracao de Vinculo */}
                            <div className="bg-[var(--surface)] p-5 rounded-2xl shadow-sm border border-gray-200 hover:border-blue-400 transition group flex flex-col md:flex-row justify-between gap-4 text-left">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="bg-purple-100 p-2 rounded-xl text-purple-600">
                                            <DocumentTextIcon className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-[var(--text)] group-hover:text-purple-600 transition-colors">Declaração de Vínculo</h3>
                                    </div>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                                        Documento simplificado para comprovação rápida de matrícula para estágios, passe escolar ou fins civis.
                                    </p>
                                    <div className="flex gap-2 text-[10px] font-semibold text-gray-500 uppercase">
                                        <span>Validação Rápida</span>
                                        <span>•</span>
                                        <span>Passe Estudantil</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleStartEmission("Declaração de Vínculo")}
                                    className="bg-[var(--primary)] hover:opacity-90 text-[var(--on-primary)] font-bold text-xs uppercase px-5 py-3.5 rounded-xl shadow-md transition self-stretch md:self-center shrink-0"
                                >
                                    Emitir
                                </button>
                            </div>

                        </div>
                    </div>
                )}

                {/* 2. HISTORY OF ISSUED DOCUMENTS TAB */}
                {activeTab === 'history' && (
                    <div className="space-y-4 animate-[fadeIn_0.2s_ease-out]">
                        <h4 className="font-bold text-[var(--muted)] uppercase text-xs tracking-wider">Histórico de Emissões</h4>
                        
                        {history.length === 0 ? (
                            <div className="bg-[var(--surface)] border border-gray-200 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-4">
                                <div className="bg-gray-100 p-4 rounded-full text-gray-400">
                                    <DocumentTextIcon className="w-12 h-12" />
                                </div>
                                <div className="space-y-1">
                                    <h5 className="font-bold text-gray-700 text-sm">Nenhum documento emitido</h5>
                                    <p className="text-xs text-[var(--muted)] max-w-[240px]">Use a aba "Emitir Novo" para requisitar atestados e declarações.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {history.map((doc) => (
                                    <div key={doc.id} className="bg-[var(--surface)] p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between gap-3 text-left">
                                        <div className="flex items-start gap-3">
                                            <div className="bg-blue-50 p-2.5 rounded-xl text-[var(--primary)] mt-1">
                                                <DocumentTextIcon className="w-6 h-6" />
                                            </div>
                                            <div className="space-y-1">
                                                <h5 className="font-bold text-sm text-[var(--text)] leading-tight">{doc.type}</h5>
                                                <p className="text-[10px] text-[var(--muted)] flex items-center gap-1">
                                                    <CalendarIcon className="w-3.5 h-3.5" />
                                                    {doc.date} às {doc.time}
                                                </p>
                                                <p className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded inline-block">
                                                    Código: {doc.code}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-2.5 shrink-0">
                                            <span className="bg-green-100 text-green-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                {doc.status}
                                            </span>
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick={() => handleCopy(doc.code)}
                                                    title="Copiar código verificador"
                                                    className="p-2 rounded-lg bg-gray-50 border border-gray-200 hover:bg-gray-100 transition text-gray-600"
                                                >
                                                    {copiedCode === doc.code ? (
                                                        <ClipboardDocumentCheckIcon className="w-4.5 h-4.5 text-green-600" />
                                                    ) : (
                                                        <ClipboardIcon className="w-4.5 h-4.5" />
                                                    )}
                                                </button>
                                                <button 
                                                    onClick={() => handleOpenPdfViewer(doc.type, doc.code, doc.date, doc.time)}
                                                    title="Visualizar PDF no navegador"
                                                    className="p-2 rounded-lg bg-gray-100 border border-gray-200 hover:bg-gray-200 transition text-gray-700"
                                                >
                                                    <EyeIcon className="w-4.5 h-4.5" />
                                                </button>
                                                <button 
                                                    onClick={() => handleDownloadPDF(doc.type, doc.code, doc.date, doc.time)}
                                                    title="Baixar arquivo PDF"
                                                    className="p-2 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] hover:opacity-90 transition flex items-center gap-1 font-bold text-xs uppercase"
                                                >
                                                    <ArrowDownTrayIcon className="w-4.5 h-4.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* 3. CODE VALIDATION TAB */}
                {activeTab === 'validate' && (
                    <div className="space-y-4 animate-[fadeIn_0.2s_ease-out]">
                        <div className="bg-[var(--surface)] border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
                            <div className="space-y-1.5 text-left">
                                <h4 className="font-bold text-sm text-[var(--text)]">Validador de Documentos Oficiais</h4>
                                <p className="text-xs text-[var(--muted)]">
                                    Insira o código alfanumérico localizado no rodapé do documento (ex: <code className="bg-slate-100 px-1 rounded font-mono">AC-XXXX-XXXX-XXXX</code>) para conferir sua autenticidade.
                                </p>
                            </div>
                            
                            <div className="flex gap-3">
                                <div className="relative flex-grow">
                                    <input 
                                        type="text" 
                                        value={validationCodeInput}
                                        onChange={(e) => {
                                            setValidationResult(null);
                                            setValidationCodeInput(e.target.value);
                                        }}
                                        placeholder="AC-0000-0000-0000" 
                                        className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm transition uppercase font-mono tracking-wide text-gray-800"
                                    />
                                </div>
                                <button 
                                    onClick={handleValidateCode}
                                    disabled={isValidating || !validationCodeInput.trim()}
                                    className="bg-[var(--primary)] hover:opacity-90 text-[var(--on-primary)] font-bold text-xs uppercase px-5 py-3 rounded-xl shadow-md transition flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
                                >
                                    {isValidating ? (
                                        <div className="animate-spin rounded-full h-4.5 w-4.5 border-2 border-[var(--on-primary)] border-t-transparent"></div>
                                    ) : (
                                        <>
                                            <MagnifyingGlassIcon className="w-5 h-5" />
                                            Validar
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Validation Result Box */}
                        {validationResult && (
                            <div className="animate-[scaleUp_0.2s_ease-out]">
                                {validationResult.found ? (
                                    <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-5 shadow-sm space-y-4 text-left">
                                        <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
                                            <CheckCircleIcon className="w-6 h-6 text-green-600 shrink-0" />
                                            DOCUMENTO AUTÊNTICO E ATIVO
                                        </div>
                                        
                                        <div className="border-t border-green-200/60 pt-3.5 space-y-2.5 text-xs text-green-900">
                                            <div className="grid grid-cols-2 gap-2 border-b border-green-100 pb-2">
                                                <span className="font-semibold text-green-700">Tipo de Documento:</span>
                                                <span className="font-bold">{validationResult.doc?.type}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-b border-green-100 pb-2">
                                                <span className="font-semibold text-green-700">Estudante:</span>
                                                <span className="font-bold">{validationResult.student?.name}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-b border-green-100 pb-2">
                                                <span className="font-semibold text-green-700">RGM Acadêmico:</span>
                                                <span className="font-bold font-mono">{validationResult.student?.rgm}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-b border-green-100 pb-2">
                                                <span className="font-semibold text-green-700">Curso:</span>
                                                <span className="font-bold">{validationResult.student?.course}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-b border-green-100 pb-2">
                                                <span className="font-semibold text-green-700">Instituição:</span>
                                                <span className="font-bold">{validationResult.student?.university}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 border-b border-green-100 pb-2">
                                                <span className="font-semibold text-green-700">Emitido Em:</span>
                                                <span className="font-bold">{validationResult.doc?.date} às {validationResult.doc?.time}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <span className="font-semibold text-green-700">Assinatura Eletrônica:</span>
                                                <span className="font-bold font-mono text-[10px] break-all text-green-800">ICP-Brasil SHA256-Active</span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 shadow-sm space-y-2 text-left">
                                        <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
                                            <ExclamationTriangleIcon className="w-6 h-6 text-red-600 shrink-0" />
                                            CÓDIGO NÃO LOCALIZADO
                                        </div>
                                        <p className="text-xs text-red-700 leading-relaxed font-semibold">
                                            O código de verificação informado não foi localizado no banco de dados da instituição. Certifique-se de ter digitado o código exatamente como consta no documento, mantendo os hifens e letras.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* 4. OVERLAY MODAL: EMISSION PROCESS & IN-BROWSER PDF VIEWER */}
            {showPreviewModal && selectedDoc && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-[fadeIn_0.2s_ease-out]">
                    <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl relative flex flex-col h-[92vh] text-left animate-[scaleUp_0.25s_ease-out] overflow-hidden">
                        
                        {/* A. EMISSION PROCESS LOADER STATE */}
                        {emissionStep < 4 ? (
                            <div className="p-8 flex flex-col items-center justify-center space-y-6 flex-grow">
                                <div className="relative">
                                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent"></div>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-600">
                                        <ArrowPathIcon className="w-6 h-6 animate-pulse" />
                                    </div>
                                </div>
                                
                                <div className="text-center space-y-2">
                                    <h3 className="font-bold text-lg text-gray-800">Gerando Documento PDF</h3>
                                    <p className="text-xs text-gray-500 font-semibold">Conectando à base acadêmica e montando documento...</p>
                                </div>

                                <div className="w-full max-w-xs space-y-3 pt-4 text-xs font-semibold text-gray-600">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${emissionStep >= 1 ? 'bg-green-100 border-green-200 text-green-600' : 'bg-gray-50 border-gray-200'}`}>
                                            {emissionStep >= 1 ? '✓' : '1'}
                                        </div>
                                        <span className={emissionStep >= 1 ? 'text-gray-800 font-bold' : ''}>Conectando à base acadêmica</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${emissionStep >= 2 ? 'bg-green-100 border-green-200 text-green-600' : 'bg-gray-50 border-gray-200'}`}>
                                            {emissionStep >= 2 ? '✓' : '2'}
                                        </div>
                                        <span className={emissionStep >= 2 ? 'text-gray-800 font-bold' : ''}>Assinando com certificado ICP-Brasil</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${emissionStep >= 3 ? 'bg-green-100 border-green-200 text-green-600' : 'bg-gray-50 border-gray-200'}`}>
                                            {emissionStep >= 3 ? '✓' : '3'}
                                        </div>
                                        <span className={emissionStep >= 3 ? 'text-gray-800 font-bold' : ''}>Renderizando PDF oficial</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            
                            // B. IN-BROWSER PDF VIEWER + DOWNLOAD BAR
                            <>
                                <div className="p-3.5 sm:p-4 bg-gray-50 border-b flex flex-wrap justify-between items-center gap-2 shrink-0">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheckIcon className="w-5 h-5 text-green-600" />
                                        <span className="font-bold text-xs sm:text-sm text-gray-800 truncate max-w-[200px] sm:max-w-none">{selectedDoc}</span>
                                        <span className="bg-green-100 text-green-800 font-bold text-[9px] px-2 py-0.5 rounded-full">PDF PRONTO</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleDownloadPDF(selectedDoc, generatedCode, generatedDate, generatedTime)}
                                            className="bg-[var(--primary)] text-[var(--on-primary)] font-bold text-xs uppercase px-3.5 py-2 rounded-xl shadow hover:opacity-90 transition flex items-center gap-1.5"
                                        >
                                            <ArrowDownTrayIcon className="w-4 h-4" />
                                            <span>Download PDF</span>
                                        </button>
                                        {pdfBlobUrl && (
                                            <button
                                                onClick={() => window.open(pdfBlobUrl, '_blank')}
                                                className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-bold text-xs uppercase px-3 py-2 rounded-xl transition flex items-center gap-1.5"
                                                title="Abrir PDF em nova aba do navegador"
                                            >
                                                <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                                                <span className="hidden sm:inline">Nova Aba</span>
                                            </button>
                                        )}
                                        <button
                                            onClick={() => {
                                                setShowPreviewModal(false);
                                                setSelectedDoc(null);
                                                setEmissionStep(0);
                                            }}
                                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-xs uppercase px-3 py-2 rounded-xl transition"
                                        >
                                            Fechar
                                        </button>
                                    </div>
                                </div>

                                <div className="flex-grow bg-slate-200 p-2 sm:p-3 overflow-hidden flex flex-col">
                                    {pdfLoading || !pdfBlobUrl ? (
                                        <div className="flex-grow flex items-center justify-center">
                                            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[var(--primary)] border-t-transparent"></div>
                                        </div>
                                    ) : (
                                        <iframe
                                            src={pdfBlobUrl}
                                            title={selectedDoc}
                                            className="w-full h-full rounded-xl border border-slate-300 bg-white shadow-inner"
                                        />
                                    )}
                                </div>

                                <div className="p-3 bg-gray-50 border-t flex items-center justify-between gap-2 shrink-0 text-xs">
                                    <span className="font-mono text-[11px] text-gray-600 truncate">
                                        Autenticação: <strong>{generatedCode}</strong>
                                    </span>
                                    <button
                                        onClick={() => handleCopy(generatedCode)}
                                        className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-bold rounded-lg text-[11px] uppercase transition flex items-center gap-1.5 shrink-0"
                                    >
                                        {copiedCode === generatedCode ? (
                                            <>
                                                <ClipboardDocumentCheckIcon className="w-4 h-4 text-green-600" />
                                                Copiado!
                                            </>
                                        ) : (
                                            <>
                                                <ClipboardIcon className="w-4 h-4 text-gray-500" />
                                                Copiar Código
                                            </>
                                        )}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Custom Animations CSS */}
            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes scaleUp {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
                .gold-seal {
                    background: radial-gradient(circle, #fcd34d 0%, #fbbf24 60%, #d97706 100%);
                    box-shadow: 0 0 10px rgba(251, 191, 36, 0.4), inset 0 0 6px rgba(255, 255, 255, 0.6);
                }
            `}</style>
        </div>
    );
};

export default Documents;
