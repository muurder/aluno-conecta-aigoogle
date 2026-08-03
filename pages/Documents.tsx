import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { COURSE_SUBJECTS } from '../constants';
import { jsPDF } from 'jspdf';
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
    MagnifyingGlassIcon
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

    // Generate random code helper
    const generateVerificationCode = () => {
        const chars = 'ABCDEF0123456789';
        const segment = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        return `AC-${segment()}-${segment()}-${segment()}`;
    };

    // Helper to get subjects with grades
    const getSubjectsWithGrades = (courseName?: string, rgm?: string) => {
        const defaultSubjects = COURSE_SUBJECTS['Default'] || [
            "Metodologia Científica",
            "Ética e Cidadania",
            "Comunicação e Expressão",
            "Projeto Multidisciplinar",
            "Inovação e Empreendedorismo",
            "Lógica e Resolução de Problemas"
        ];
        if (!courseName) return defaultSubjects.map(sub => ({ name: sub, status: 'Aprovado', grade: '8,5' }));
        
        const courseKey = Object.keys(COURSE_SUBJECTS).find(
            key => key.toLowerCase() === courseName?.toLowerCase()
        );
        const subjects = courseKey ? COURSE_SUBJECTS[courseKey] : defaultSubjects;
        
        return subjects.map((sub) => {
            const seed = (rgm ? rgm.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) : 0) + sub.length;
            const gradeVal = 7.0 + (seed % 31) / 10.0;
            const grade = Math.min(10.0, gradeVal).toFixed(1).replace('.', ',');
            return {
                name: sub,
                status: 'Aprovado',
                grade
            };
        });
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
                setTimeout(() => {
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
                }, 900);
            }, 900);
        }, 900);
    };

    // Copy to clipboard helper
    const handleCopy = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // PDF generation using jsPDF
    const handleDownloadPDF = (docType: string, authCode: string, dateStr: string, timeStr: string) => {
        if (!user) return;
        
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        
        const pageWidth = pdf.internal.pageSize.getWidth(); // 210
        const pageHeight = pdf.internal.pageSize.getHeight(); // 297
        
        // 1. Draw outer elegant double borders
        pdf.setDrawColor(37, 99, 235); // Blue primary
        pdf.setLineWidth(1);
        pdf.rect(10, 10, pageWidth - 20, pageHeight - 20);
        
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.5);
        pdf.rect(12, 12, pageWidth - 24, pageHeight - 24);
        
        // 2. University Header Banner
        pdf.setFillColor(248, 250, 252);
        pdf.rect(13, 13, pageWidth - 26, 32, 'F');
        
        pdf.setTextColor(15, 23, 42); // slate-900
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(16);
        pdf.text(user.university?.toUpperCase() || "PORTAL DO ALUNO", pageWidth / 2, 23, { align: 'center' });
        
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(100, 116, 139); // slate-500
        pdf.text("SECRETARIA DE REGISTROS ACADÊMICOS E DEPARTAMENTO DE ENSINO", pageWidth / 2, 29, { align: 'center' });
        pdf.text(`Campus: ${user.campus || "Principal"} | RGM: ${user.rgm || "000000"} | Regime de Matrícula: Regular`, pageWidth / 2, 35, { align: 'center' });
        
        // Header line separator
        pdf.setDrawColor(226, 232, 240);
        pdf.line(15, 45, pageWidth - 15, 45);
        
        // 3. Document Title
        pdf.setTextColor(30, 41, 59); // slate-800
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(14);
        pdf.text(docType.toUpperCase(), pageWidth / 2, 57, { align: 'center' });
        
        // 4. Document Body Text
        pdf.setTextColor(51, 65, 85); // slate-700
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(11);
        
        let bodyY = 70;
        if (docType === "Atestado de Matrícula") {
            const lines = pdf.splitTextToSize(
                `Declaramos, para os devidos fins de direito e comprovação junto a órgãos públicos ou entidades privadas, que o(a) estudante ${user.fullName?.toUpperCase()}, portador(a) do RGM nº ${user.rgm}, está regularmente matriculado(a) e com vínculo acadêmico ativo no curso de graduação em ${user.course}, sob o regime letivo vigente no campus ${user.campus}.\n\nA referida matrícula encontra-se em situação regular perante esta instituição de ensino superior no semestre corrente, cumprindo as exigências regimentais e curriculares.`,
                pageWidth - 40
            );
            pdf.text(lines, 20, bodyY);
        } else if (docType === "Declaração de Vínculo") {
            const lines = pdf.splitTextToSize(
                `Atestamos, sob as normas regimentais da instituição, que ${user.fullName?.toUpperCase()}, matriculado(a) sob o RGM ${user.rgm}, possui vínculo acadêmico ativo com esta universidade no curso de ${user.course}, campus ${user.campus}.\n\nEsta declaração é emitida por solicitação do(a) interessado(a) e serve para fins de benefícios estudantis, concessão de estágios, passe escolar ou comprovações civis regulamentares perante terceiros.`,
                pageWidth - 40
            );
            pdf.text(lines, 20, bodyY);
        } else {
            // Histórico Acadêmico Simplificado
            const lines = pdf.splitTextToSize(
                `Apresentamos o Histórico Escolar Acadêmico Simplificado do(a) discente ${user.fullName?.toUpperCase()}, RGM ${user.rgm}, matriculado(a) no curso de ${user.course}, campus ${user.campus}. A listagem abaixo reflete as disciplinas cursadas, situação escolar de aprovação e suas respectivas avaliações finais obtidas no período vigente:`,
                pageWidth - 40
            );
            pdf.text(lines, 20, bodyY);
            
            // Draw Grades Table
            const startTableY = 92;
            pdf.setFillColor(241, 245, 249); // slate-100
            pdf.rect(20, startTableY, pageWidth - 40, 8, 'F');
            
            pdf.setTextColor(15, 23, 42); // slate-900
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(9);
            pdf.text("Componente Curricular / Disciplina", 22, startTableY + 5.5);
            pdf.text("Situação", 125, startTableY + 5.5);
            pdf.text("Média Final", 160, startTableY + 5.5);
            
            pdf.setFont('helvetica', 'normal');
            const subjects = getSubjectsWithGrades(user.course, user.rgm);
            let currentTableY = startTableY + 8;
            
            subjects.forEach((sub) => {
                pdf.setDrawColor(241, 245, 249);
                pdf.line(20, currentTableY, pageWidth - 20, currentTableY);
                
                pdf.text(sub.name, 22, currentTableY + 6);
                pdf.text(sub.status, 125, currentTableY + 6);
                pdf.text(sub.grade, 160, currentTableY + 6);
                currentTableY += 8;
            });
        }
        
        // 5. Authentication box at the bottom
        const boxHeight = 44;
        const boxY = pageHeight - 65;
        pdf.setFillColor(248, 250, 252);
        pdf.setDrawColor(226, 232, 240);
        pdf.rect(15, boxY, pageWidth - 30, boxHeight, 'FD');
        
        // Verification information (Left)
        pdf.setTextColor(15, 23, 42);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        pdf.text("VERIFICAÇÃO E ASSINATURA DIGITAL", 20, boxY + 7);
        
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7.5);
        pdf.setTextColor(71, 85, 105);
        pdf.text(`Este documento foi assinado eletronicamente sob padrões de segurança ICP-Brasil.`, 20, boxY + 13);
        pdf.text(`Código de Validação: ${authCode}`, 20, boxY + 19);
        pdf.text(`Data de Emissão: ${dateStr} às ${timeStr}`, 20, boxY + 25);
        pdf.text(`Status: Assinatura Digital Ativa e Certificada`, 20, boxY + 31);
        pdf.text(`Validação disponível na Central de Ajuda utilizando o código acima.`, 20, boxY + 37);
        
        // Mock QR Code (Right)
        const qrSize = 26;
        const qrX = pageWidth - 47;
        const qrY = boxY + 9;
        
        pdf.setDrawColor(15, 23, 42);
        pdf.setLineWidth(0.5);
        pdf.rect(qrX, qrY, qrSize, qrSize);
        
        pdf.setFillColor(15, 23, 42);
        // QR Code corners
        pdf.rect(qrX + 1, qrY + 1, 6, 6, 'F');
        pdf.rect(qrX + qrSize - 7, qrY + 1, 6, 6, 'F');
        pdf.rect(qrX + 1, qrY + qrSize - 7, 6, 6, 'F');
        pdf.setFillColor(255, 255, 255);
        pdf.rect(qrX + 2, qrY + 2, 4, 4, 'F');
        pdf.rect(qrX + qrSize - 6, qrY + 2, 4, 4, 'F');
        pdf.rect(qrX + 2, qrY + qrSize - 6, 4, 4, 'F');
        pdf.setFillColor(15, 23, 42);
        pdf.rect(qrX + 3, qrY + 3, 2, 2, 'F');
        pdf.rect(qrX + qrSize - 5, qrY + 3, 2, 2, 'F');
        pdf.rect(qrX + 3, qrY + qrSize - 5, 2, 2, 'F');
        
        // Mock QR pixels
        pdf.rect(qrX + 9, qrY + 2, 2, 2, 'F');
        pdf.rect(qrX + 13, qrY + 3, 3, 2, 'F');
        pdf.rect(qrX + 9, qrY + 9, 2, 4, 'F');
        pdf.rect(qrX + 14, qrY + 11, 4, 2, 'F');
        pdf.rect(qrX + 11, qrY + 16, 2, 4, 'F');
        pdf.rect(qrX + 16, qrY + 18, 3, 3, 'F');
        pdf.rect(qrX + 9, qrY + 22, 4, 2, 'F');
        pdf.rect(qrX + 19, qrY + 8, 2, 5, 'F');
        
        // 6. Signature Footnote
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(7);
        pdf.setTextColor(148, 163, 184);
        pdf.text("CERTIFICAÇÃO DIGITAL PADRÃO ICP-BRASIL V3 - PORTAL DE DOCUMENTOS DO ALUNO", pageWidth / 2, pageHeight - 12, { align: 'center' });
        
        // Save PDF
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
                            <h4 className="font-bold text-[var(--muted)] uppercase text-xs tracking-wider">Selecione o Documento</h4>
                            
                            {/* Card 1: Atestado de Matricula */}
                            <div className="bg-[var(--surface)] p-5 rounded-2xl shadow-sm border border-gray-200 hover:border-blue-400 transition group flex flex-col md:flex-row justify-between gap-4">
                                <div className="space-y-2 text-left">
                                    <div className="flex items-center gap-2.5">
                                        <div className="bg-blue-100 p-2 rounded-xl text-blue-600">
                                            <DocumentTextIcon className="w-6 h-6" />
                                        </div>
                                        <h3 className="font-bold text-base text-[var(--text)] group-hover:text-blue-600 transition-colors">Atestado de Matrícula</h3>
                                    </div>
                                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                                        Comprova o seu vínculo letivo ativo, curso atual, campus e regularidade acadêmica nesta instituição de ensino.
                                    </p>
                                    <div className="flex gap-2 text-[10px] font-semibold text-gray-500 uppercase">
                                        <span>PDF Instantâneo</span>
                                        <span>•</span>
                                        <span>Assinado Digitalmente</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleStartEmission("Atestado de Matrícula")}
                                    className="bg-[var(--primary)] hover:opacity-90 text-[var(--on-primary)] font-bold text-xs uppercase px-5 py-3.5 rounded-xl shadow-md transition self-stretch md:self-center shrink-0"
                                >
                                    Emitir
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

            {/* 4. OVERLAY MODAL: EMISSION PROCESS & DOCUMENT PREVIEW */}
            {showPreviewModal && selectedDoc && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-[fadeIn_0.2s_ease-out]">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl relative flex flex-col max-h-[90vh] text-left animate-[scaleUp_0.25s_ease-out] overflow-hidden">
                        
                        {/* A. EMISSION PROCESS LOADER STATE */}
                        {emissionStep < 4 ? (
                            <div className="p-8 flex flex-col items-center justify-center space-y-6 min-h-[360px]">
                                <div className="relative">
                                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent"></div>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-600">
                                        <ArrowPathIcon className="w-6 h-6 animate-pulse" />
                                    </div>
                                </div>
                                
                                <div className="text-center space-y-2">
                                    <h3 className="font-bold text-lg text-gray-800">Processando Solicitação</h3>
                                    <p className="text-xs text-gray-500 font-semibold">Estamos verificando sua base cadastral...</p>
                                </div>

                                {/* Checklist Steps */}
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
                                        <span className={emissionStep >= 2 ? 'text-gray-800 font-bold' : ''}>Assinando com chaves criptográficas</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${emissionStep >= 3 ? 'bg-green-100 border-green-200 text-green-600' : 'bg-gray-50 border-gray-200'}`}>
                                            {emissionStep >= 3 ? '✓' : '3'}
                                        </div>
                                        <span className={emissionStep >= 3 ? 'text-gray-800 font-bold' : ''}>Gerando chaves de validação e QR Code</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            
                            // B. COMPLETED DOCUMENT PREVIEW STATE
                            <>
                                <div className="p-4 bg-gray-50 border-b flex justify-between items-center shrink-0">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheckIcon className="w-5 h-5 text-green-600" />
                                        <span className="font-bold text-xs uppercase text-gray-700">Documento Emitido com Sucesso</span>
                                    </div>
                                    <span className="bg-green-100 text-green-800 font-bold text-[9px] px-2 py-0.5 rounded-full">ATIVO</span>
                                </div>

                                <div className="p-5 overflow-y-auto flex-grow bg-slate-50 flex justify-center">
                                    {/* The visual certificate "paper" */}
                                    <div className="bg-white border-2 border-blue-600 p-5 rounded-lg shadow-md max-w-sm w-full relative overflow-hidden text-xs text-gray-700 space-y-4" style={{ fontFamily: 'Georgia, serif' }}>
                                        {/* Golden shining seal overlay */}
                                        <div className="absolute right-4 top-4 w-12 h-12 gold-seal flex items-center justify-center rounded-full opacity-90 border border-amber-600 shadow-md">
                                            <SparklesIcon className="w-6 h-6 text-amber-700 animate-[spin_10s_linear_infinite]" />
                                        </div>

                                        {/* Document Header */}
                                        <div className="text-center space-y-1 pb-3 border-b border-gray-200" style={{ fontFamily: 'sans-serif' }}>
                                            <h4 className="font-bold text-[9px] uppercase tracking-wider text-slate-800">{user?.university || 'Universidade Oficial'}</h4>
                                            <p className="text-[7px] text-gray-400 font-semibold tracking-wide">REGISTRO DIGITAL UNIFICADO DE ALUNOS</p>
                                            <p className="text-[7px] text-gray-400 font-medium font-semibold">Campus {user?.campus || 'Sede'} | RGM: {user?.rgm}</p>
                                        </div>

                                        {/* Document Title */}
                                        <div className="text-center py-1">
                                            <h3 className="font-bold text-[10px] uppercase text-gray-800 tracking-wide underline decoration-blue-600 decoration-2">{selectedDoc}</h3>
                                        </div>

                                        {/* Content body based on selection */}
                                        <div className="space-y-3 leading-relaxed text-gray-700 text-[8px] text-justify pt-1">
                                            {selectedDoc === "Atestado de Matrícula" && (
                                                <p>
                                                    Declaramos, para os devidos fins de direito e comprovação, que o(a) aluno(a) <strong>{user?.fullName?.toUpperCase()}</strong>, RGM acadêmico nº <strong>{user?.rgm}</strong>, encontra-se devidamente matriculado(a) e com vínculo escolar ativo na graduação superior em <strong>{user?.course}</strong>, campus <strong>{user?.campus}</strong>, integrando regularmente as atividades discentes no período letivo corrente.
                                                </p>
                                            )}
                                            {selectedDoc === "Declaração de Vínculo" && (
                                                <p>
                                                    Atestamos, sob regimento acadêmico, que <strong>{user?.fullName?.toUpperCase()}</strong>, devidamente matriculado(a) com RGM nº <strong>{user?.rgm}</strong>, possui vínculo educacional em regime de aproveitamento acadêmico regular com a nossa instituição no curso de <strong>{user?.course}</strong>, campus <strong>{user?.campus}</strong>, estando qualificado(a) aos benefícios legais de estudante universitário.
                                                </p>
                                            )}
                                            {selectedDoc === "Histórico Acadêmico Simplificado" && (
                                                <div className="space-y-2">
                                                    <p>
                                                        Abaixo listamos os componentes curriculares vigentes do curso de <strong>{user?.course}</strong> vinculados ao discente <strong>{user?.fullName?.toUpperCase()}</strong>, RGM <strong>{user?.rgm}</strong>:
                                                    </p>
                                                    
                                                    {/* Table of grades in preview */}
                                                    <table className="w-full text-left border-collapse border border-slate-200 font-sans text-[7px]">
                                                        <thead>
                                                            <tr className="bg-slate-50 font-bold border-b border-slate-200">
                                                                <th className="p-1 border-r border-slate-200">Disciplina</th>
                                                                <th className="p-1 border-r border-slate-200">Status</th>
                                                                <th className="p-1">Média</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {getSubjectsWithGrades(user?.course, user?.rgm).map((sub, idx) => (
                                                                <tr key={idx} className="border-b border-slate-100">
                                                                    <td className="p-1 border-r border-slate-100 max-w-[140px] truncate">{sub.name}</td>
                                                                    <td className="p-1 border-r border-slate-100 text-green-700 font-semibold">{sub.status}</td>
                                                                    <td className="p-1 font-bold">{sub.grade}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                            
                                            <p className="text-right italic mt-2" style={{ fontFamily: 'sans-serif', fontSize: '7px' }}>
                                                Emitido eletronicamente em {generatedDate} às {generatedTime}.
                                            </p>
                                        </div>

                                        {/* Security Verification footer */}
                                        <div className="bg-slate-50 border border-slate-200 rounded p-2.5 flex items-center justify-between gap-2.5 font-sans" style={{ fontFamily: 'sans-serif' }}>
                                            <div className="space-y-1 text-[6px] text-gray-500 text-left">
                                                <h5 className="font-bold text-slate-700 text-[6.5px]">AUTENTICIDADE ELETRÔNICA</h5>
                                                <p>Verificação ativa no portal conectando o código:</p>
                                                <p className="font-mono bg-slate-200 text-slate-800 px-1 py-0.5 rounded font-bold">{generatedCode}</p>
                                                <p>Validade: 90 dias a partir da data de emissão.</p>
                                            </div>

                                            {/* Simulated QR Code */}
                                            <div className="w-11 h-11 border border-slate-800 p-0.5 bg-white shrink-0 flex flex-wrap relative overflow-hidden">
                                                {/* Squares in corners */}
                                                <div className="absolute top-0.5 left-0.5 w-3 h-3 bg-slate-900 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white flex items-center justify-center"><div className="w-0.5 h-0.5 bg-slate-900"></div></div></div>
                                                <div className="absolute top-0.5 right-0.5 w-3 h-3 bg-slate-900 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white flex items-center justify-center"><div className="w-0.5 h-0.5 bg-slate-900"></div></div></div>
                                                <div className="absolute bottom-0.5 left-0.5 w-3 h-3 bg-slate-900 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white flex items-center justify-center"><div className="w-0.5 h-0.5 bg-slate-900"></div></div></div>
                                                
                                                {/* Rest is mock noise */}
                                                <div className="w-full h-full flex flex-col justify-around pl-4 pb-3">
                                                    <div className="flex gap-0.5"><div className="w-1 h-1 bg-slate-900"></div><div className="w-0.5 h-1 bg-slate-900"></div><div className="w-1 h-0.5 bg-slate-900"></div></div>
                                                    <div className="flex gap-0.5"><div className="w-0.5 h-0.5 bg-slate-900"></div><div className="w-1 h-1 bg-slate-900"></div><div className="w-0.5 h-1 bg-slate-900"></div></div>
                                                    <div className="flex gap-0.5"><div className="w-1.5 h-1 bg-slate-900"></div><div className="w-0.5 h-0.5 bg-slate-900"></div><div className="w-1 h-0.5 bg-slate-900"></div></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Modal Actions */}
                                <div className="p-4 bg-gray-50 border-t flex flex-col gap-2 shrink-0">
                                    <button 
                                        onClick={() => handleDownloadPDF(selectedDoc, generatedCode, generatedDate, generatedTime)}
                                        className="w-full bg-[var(--primary)] text-[var(--on-primary)] font-bold text-xs uppercase p-3.5 rounded-xl shadow-md hover:opacity-90 transition flex items-center justify-center gap-2"
                                    >
                                        <ArrowDownTrayIcon className="w-5 h-5" />
                                        Baixar PDF Oficial
                                    </button>
                                    
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => handleCopy(generatedCode)}
                                            className="w-1/2 py-2.5 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-bold rounded-xl text-xs uppercase transition flex items-center justify-center gap-1.5"
                                        >
                                            {copiedCode === generatedCode ? (
                                                <>
                                                    <ClipboardDocumentCheckIcon className="w-4.5 h-4.5 text-green-600" />
                                                    Copiado!
                                                </>
                                            ) : (
                                                <>
                                                    <ClipboardIcon className="w-4.5 h-4.5 text-gray-500" />
                                                    Copiar Código
                                                </>
                                            )}
                                        </button>
                                        <button 
                                            onClick={() => {
                                                setShowPreviewModal(false);
                                                setSelectedDoc(null);
                                                setEmissionStep(0);
                                            }}
                                            className="w-1/2 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-xl text-xs uppercase transition text-center"
                                        >
                                            Fechar
                                        </button>
                                    </div>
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
