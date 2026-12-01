

import React, { useState, useCallback, useEffect } from 'react';
// FIX: Update react-router-dom import to v6. 'useHistory' is replaced by 'useNavigate'.
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, UniversityName, UserDocumentData, DocumentSubjectItem } from '../types';
import { universityNames } from '../types';
import { COURSE_LIST, UNIVERSITY_DETAILS } from '../constants';
import { getDefaultDocumentData, generateFakeDocumentData, generateSingleDocumentField } from '../utils/documentPdf';
import SearchableSelect from '../components/SearchableSelect';
import { ArrowLeftIcon, CameraIcon } from '@heroicons/react/24/solid';
import { ArrowPathIcon, CheckCircleIcon, ExclamationCircleIcon, XMarkIcon, PlusIcon, TrashIcon, SparklesIcon } from '@heroicons/react/24/outline';


// --- Toast Component ---
const Toast: React.FC<{ message: string; type: 'success' | 'error'; show: boolean; onClose: () => void }> = ({ message, type, show, onClose }) => {
    useEffect(() => {
        if (show) {
            const timer = setTimeout(() => onClose(), 4000);
            return () => clearTimeout(timer);
        }
    }, [show, onClose]);

    if (!show) return null;

    const isSuccess = type === 'success';
    const bgColor = isSuccess ? 'bg-green-600' : 'bg-red-600';
    const Icon = isSuccess ? CheckCircleIcon : ExclamationCircleIcon;

    // Bulletproof top-centered toast styling on mobile (uses margins/left/right, no translate-x centering needed to prevent clipping)
    const positionClasses = `
        fixed z-[100] left-4 right-4 top-[calc(env(safe-area-inset-top,0px)+1rem)] mx-auto max-w-md
        md:left-auto md:right-5 md:bottom-5 md:top-auto md:w-auto md:max-w-sm
    `;

    return (
        <div 
            className={`${positionClasses} flex items-center gap-4 p-4 rounded-lg shadow-2xl text-white ${bgColor} animate-toast`}
            role="alert"
        >
            <Icon className="w-6 h-6 flex-shrink-0" />
            <p className="text-sm font-semibold flex-1 min-w-0 break-words">{message}</p>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20">
                <XMarkIcon className="w-5 h-5" />
            </button>
            <style>{`
                @keyframes slide-in-top {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes slide-in-right {
                    from { opacity: 0; transform: translateX(100%); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .animate-toast {
                    animation: slide-in-top 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
                @media (min-width: 768px) {
                    .animate-toast {
                        animation-name: slide-in-right;
                    }
                }
            `}</style>
        </div>
    );
};


// Helper function to compress images client-side before upload
const compressImage = (file: File, options: { maxWidth: number; maxHeight: number; quality: number }): Promise<{ compressedFile: File; previewUrl: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onerror = reject;
        reader.onload = (e) => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                let { width, height } = img;

                if (width > height) {
                    if (width > options.maxWidth) {
                        height = Math.round((height * options.maxWidth) / width);
                        width = options.maxWidth;
                    }
                } else {
                    if (height > options.maxHeight) {
                        width = Math.round((width * options.maxHeight) / height);
                        height = options.maxHeight;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Could not get canvas context.'));
                }
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            return reject(new Error('Canvas to Blob conversion failed.'));
                        }
                        const fileName = file.name.split('.').slice(0, -1).join('.') + '.jpeg';
                        const compressedFile = new File([blob], fileName, {
                            type: 'image/jpeg',
                            lastModified: Date.now(),
                        });
                        const previewUrl = URL.createObjectURL(blob);
                        resolve({ compressedFile, previewUrl });
                    },
                    'image/jpeg',
                    options.quality
                );
            };
            img.src = e.target?.result as string;
        };
    });
};


const EditProfile: React.FC = () => {
    const { user, updateUser, changePassword, universities, universityDetails } = useAuth();
    const { themesRegistry, setCurrentThemeById, resetToDefaultTheme } = useTheme();
    // FIX: Use useNavigate() for navigation in react-router-dom v6.
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    
    // The App's routing logic ensures this component only renders for authenticated users,
    // so 'user' should not be null. Returning null is a safeguard.
    if (!user) {
        return null;
    }
    
    const tabParam = searchParams.get('tab');
    const activeSubTab: 'profile' | 'documents' | 'password' =
        tabParam === 'documents' ? 'documents' : tabParam === 'password' ? 'password' : 'profile';
    const [formData, setFormData] = useState<User>(user);
    const [docForm, setDocForm] = useState<Required<UserDocumentData>>(() => getDefaultDocumentData(user));
    const [docLoading, setDocLoading] = useState(false);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [imageProcessing, setImageProcessing] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' });

    // Live theme preview
    useEffect(() => {
        if (formData.theme) {
            setCurrentThemeById(formData.theme);
        }
    }, [formData.theme, setCurrentThemeById]);

    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        
        setFormData(prevData => {
            if (!prevData) return prevData;
            const newFormData = { ...prevData, [name]: value };

            if (name === 'university') {
                const university = value;
                const details = universityDetails[university] || UNIVERSITY_DETAILS[university as any];
                newFormData.campus = details?.campuses[0] || ''; 

                 // Auto-update theme if source is 'auto' or 'system'
                 if (prevData.themeSource === 'auto' || prevData.themeSource === 'system') {
                    const themeId = Object.values(themesRegistry).find(t => t.name === university)?.id || 'default';
                    newFormData.theme = themeId;
                    newFormData.themeSource = 'auto';
                }
            }

            return newFormData;
        });
    }, [themesRegistry]);

    const handleThemeSelect = (themeId: string) => {
        setFormData(prev => ({
            ...prev!,
            theme: themeId,
            themeSource: 'user'
        }));
    };

    const handleRestoreDefaultTheme = () => {
        resetToDefaultTheme();
        setFormData(prev => ({
            ...prev!,
            theme: 'default',
            themeSource: 'system'
        }));
        setToast({show: true, message: "Tema padrão restaurado", type: 'success'});
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (!file.type.startsWith('image/')) {
                 setToast({ show: true, message: 'Por favor, selecione um arquivo de imagem.', type: 'error' });
                 return;
            }

            setImageProcessing(true);
            try {
                const { compressedFile, previewUrl } = await compressImage(file, { maxWidth: 1024, maxHeight: 1024, quality: 0.8 });
                setPhotoFile(compressedFile);
                setFormData(prev => {
                    if (!prev) return prev;
                    // Revoke the old blob URL to prevent memory leaks, if it exists
                    if (prev.photo && prev.photo.startsWith('blob:')) {
                        URL.revokeObjectURL(prev.photo);
                    }
                    return { ...prev, photo: previewUrl };
                });
            } catch (err) {
                 console.error("Image processing failed:", err);
                 setToast({ show: true, message: 'Falha ao processar a imagem. Tente uma imagem diferente.', type: 'error' });
            } finally {
                setImageProcessing(false);
            }
        }
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Create a payload with only the fields that can be updated by the user
            const dataToUpdate: Partial<User> = {
                fullName: formData.fullName,
                institutionalLogin: formData.institutionalLogin,
                rgm: formData.rgm,
                university: formData.university,
                course: formData.course,
                campus: formData.campus,
                validity: formData.validity,
                birthDate: formData.birthDate || '',
                gender: formData.gender || 'outro',
                theme: formData.theme,
                themeSource: formData.themeSource,
                cardStyle: formData.cardStyle || 'old',
            };
            await updateUser(formData.uid, dataToUpdate, photoFile ?? undefined);
            setToast({ show: true, message: 'Perfil atualizado com sucesso!', type: 'success' });
            setTimeout(() => navigate('/profile'), 2000);
        } catch(err) {
            setToast({ show: true, message: 'Falha ao atualizar o perfil. Tente novamente.', type: 'error' });
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDocFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setDocForm(prev => ({ ...prev, [name]: value }));
    };

    const handleDisciplineChange = (index: number, field: keyof DocumentSubjectItem, value: string) => {
        setDocForm(prev => {
            const next = [...prev.disciplinas];
            next[index] = { ...next[index], [field]: value };
            return { ...prev, disciplinas: next };
        });
    };

    const handleAddDiscipline = () => {
        setDocForm(prev => ({
            ...prev,
            disciplinas: [...prev.disciplinas, { nome: '', inicio: '01/02/2027', termino: '30/06/2027' }],
        }));
    };

    const handleRemoveDiscipline = (index: number) => {
        setDocForm(prev => ({
            ...prev,
            disciplinas: prev.disciplinas.filter((_, idx) => idx !== index),
        }));
    };

    const handleResetDocDefaults = () => {
        const defaults = getDefaultDocumentData({ ...formData, documentData: undefined });
        setDocForm(defaults);
        setToast({ show: true, message: 'Dados padrão do curso restaurados.', type: 'success' });
    };

    const handleAutoFillFakeDocs = () => {
        const fakeData = generateFakeDocumentData(formData);
        setDocForm(fakeData);
        setToast({ show: true, message: 'Todos os campos foram gerados com dados fictícios!', type: 'success' });
    };

    const handleGenerateSingleField = <K extends keyof UserDocumentData>(field: K) => {
        const newVal = generateSingleDocumentField(field, formData);
        setDocForm(prev => ({ ...prev, [field]: newVal }));
    };

    const handleSaveDocuments = async (e: React.FormEvent) => {
        e.preventDefault();
        setDocLoading(true);
        try {
            await updateUser(formData.uid, { documentData: docForm });
            setToast({ show: true, message: 'Dados salvos! Abrindo Meus Documentos...', type: 'success' });
            setTimeout(() => navigate('/documents'), 1000);
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: 'Falha ao salvar os dados dos documentos.', type: 'error' });
        } finally {
            setDocLoading(false);
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');

        if (newPassword.length < 6) {
            setPasswordError('A nova senha deve ter pelo menos 6 caracteres.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('As senhas não coincidem.');
            return;
        }

        setPasswordLoading(true);
        try {
            await changePassword(newPassword);
            setPasswordSuccess('Senha alterada com sucesso!');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err: any) {
            console.error(err);
             if (err.code === 'auth/requires-recent-login') {
                setPasswordError('Esta operação é sensível e requer autenticação recente. Por favor, faça login novamente e tente de novo.');
            } else {
                setPasswordError('Falha ao alterar a senha. Tente novamente.');
            }
        } finally {
            setPasswordLoading(false);
        }
    };

    const inputClasses = "w-full p-3 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[var(--accent)] focus:border-[var(--accent)] transition-shadow bg-white";
    const selectClasses = `${inputClasses} appearance-none`;
    const labelClasses = "block text-sm font-medium text-gray-600 mb-1";
    
    const themeOptions = Object.values(themesRegistry)
        .sort((a, b) => (a.id === 'default' ? -1 : b.id === 'default' ? 1 : a.name.localeCompare(b.name)));

    return (
        <div className="flex-grow flex flex-col bg-gray-100 min-h-[100dvh]">
            <Toast {...toast} onClose={() => setToast(prev => ({ ...prev, show: false }))} />
            <header className="p-4 flex items-center text-gray-800 bg-white shadow-sm sticky top-0 z-10 border-b">
                <button onClick={() => navigate(-1)} className="mr-4 p-1 rounded-full hover:bg-gray-100 transition" style={{ minWidth: 36, minHeight: 36 }}>
                    <ArrowLeftIcon className="w-6 h-6" />
                </button>
                <h1 className="font-bold text-lg">
                    {activeSubTab === 'documents'
                        ? 'Editar Documentos'
                        : activeSubTab === 'password'
                        ? 'Alterar Senha'
                        : 'Meus Dados Pessoais'}
                </h1>
            </header>

            <main className="flex-grow overflow-y-auto p-4 max-w-lg mx-auto w-full space-y-6">
                {activeSubTab === 'profile' ? (
                    /* Profile Info Form */
                    <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-white rounded-2xl shadow-md">
                        <h2 className="text-lg font-bold text-gray-800 border-b pb-2">Dados Pessoais</h2>
                        
                        <div className="flex justify-center -mt-2 mb-6">
                            <div className="relative w-32 h-32">
                                <img 
                                    src={formData.photo || 'https://i.imgur.com/V4RclNb.png'} 
                                    alt="Profile" 
                                    className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg" 
                                />
                                <label 
                                    htmlFor="photo-upload" 
                                    className="absolute bottom-1 right-1 bg-[var(--primary)] text-[var(--on-primary)] rounded-full p-2 shadow-md cursor-pointer hover:opacity-90 transition"
                                >
                                    {imageProcessing ? <ArrowPathIcon className="w-5 h-5 animate-spin" /> : <CameraIcon className="w-5 h-5" />}
                                </label>
                                <input id="photo-upload" name="photo" type="file" className="sr-only" onChange={handlePhotoUpload} accept="image/*"/>
                            </div>
                        </div>
                        
                        <div>
                            <label className={labelClasses}>Login Institucional</label>
                            <input name="institutionalLogin" value={formData.institutionalLogin} onChange={handleInputChange} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Nome Completo</label>
                            <input name="fullName" value={formData.fullName} onChange={handleInputChange} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Data de Nascimento</label>
                            <input type="date" name="birthDate" value={formData.birthDate || ''} onChange={handleInputChange} className={inputClasses} />
                        </div>
                        <div>
                            <label className={labelClasses}>Gênero</label>
                            <select name="gender" value={formData.gender || 'outro'} onChange={handleInputChange} className={inputClasses}>
                                <option value="masculino">Masculino</option>
                                <option value="feminino">Feminino</option>
                                <option value="outro">Outro / Não informado</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>RGM</label>
                            <input name="rgm" value={formData.rgm} onChange={handleInputChange} className={`${inputClasses}`} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Seu Email (para login)</label>
                            <input name="email" value={formData.email} readOnly className={`${inputClasses} bg-gray-100`} />
                        </div>
                        <h2 className="text-lg font-bold text-gray-800 border-b pb-2 pt-4">Dados Acadêmicos</h2>
                         <div>
                            <label className={labelClasses}>Faculdade</label>
                            <SearchableSelect
                                value={formData.university}
                                options={universities.map(uni => uni.name)}
                                onChange={(val) => handleInputChange({ target: { name: 'university', value: val } } as any)}
                                placeholder="Selecione a faculdade"
                                searchPlaceholder="Pesquisar faculdade..."
                            />
                        </div>
                        <div>
                            <label className={labelClasses}>Curso</label>
                            <SearchableSelect
                                value={formData.course}
                                options={COURSE_LIST}
                                onChange={(val) => handleInputChange({ target: { name: 'course', value: val } } as any)}
                                placeholder="Selecione o curso"
                                searchPlaceholder="Pesquisar curso..."
                            />
                        </div>
                         <div>
                            <label className={labelClasses}>Campus</label>
                            <div className="relative">
                                <select name="campus" value={formData.campus} onChange={handleInputChange} className={selectClasses} required>
                                    {(universityDetails[formData.university] || UNIVERSITY_DETAILS[formData.university as any])?.campuses.map(campus => <option key={campus} value={campus}>{campus}</option>)}
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-700">
                                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                </div>
                            </div>
                        </div>
                         <div>
                            <label className={labelClasses}>Validade da Carteirinha</label>
                            <input name="validity" value={formData.validity} onChange={handleInputChange} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Estilo da Carteirinha Virtual</label>
                            <div className="relative">
                                <select name="cardStyle" value={formData.cardStyle || 'old'} onChange={handleInputChange} className={selectClasses}>
                                    <option value="old">Modelo Clássico (Padrão)</option>
                                    <option value="new">Modelo Premium (Claro)</option>
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-700">
                                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                </div>
                            </div>
                        </div>
                        
                        <h2 className="text-lg font-bold text-gray-800 border-b pb-2 pt-4">Tema do Aplicativo</h2>
                        <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-3">
                            {themeOptions.map(theme => (
                                <div key={theme.id} onClick={() => handleThemeSelect(theme.id)} className="cursor-pointer">
                                    <div className={`w-full h-16 rounded-lg border-2 flex items-center justify-center transition-all ${formData.theme === theme.id ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] ring-offset-2' : 'border-gray-300'}`} style={{ backgroundColor: theme.tokens.surface }}>
                                        <div className="flex items-center gap-1">
                                            <div className="w-4 h-8 rounded" style={{ backgroundColor: theme.tokens.primary }}></div>
                                            <div className="w-4 h-8 rounded" style={{ backgroundColor: theme.tokens.accent }}></div>
                                            <div className="w-4 h-8 rounded" style={{ backgroundColor: theme.tokens.secondary }}></div>
                                        </div>
                                    </div>
                                    <p className={`text-center text-xs mt-1 font-medium ${formData.theme === theme.id ? 'text-[var(--primary)]' : 'text-gray-600'}`}>
                                        {theme.name.replace('Universidade ', '').replace(' (Default)','')}
                                    </p>
                                </div>
                            ))}
                        </div>
                         <button type="button" onClick={handleRestoreDefaultTheme} className="w-full text-sm text-center text-gray-600 hover:text-blue-600 p-2">Restaurar Padrão</button>
                        
                        <button type="submit" disabled={loading || imageProcessing} className="w-full mt-4 bg-[var(--primary)] text-[var(--on-primary)] font-bold p-3 rounded-lg hover:opacity-90 disabled:opacity-70">
                            {loading ? 'Salvando...' : 'Salvar Alterações do Perfil'}
                        </button>
                    </form>
                ) : activeSubTab === 'documents' ? (
                    /* Document Data Edit Form */
                    <form onSubmit={handleSaveDocuments} className="p-6 space-y-4 bg-white rounded-2xl shadow-md">
                        <div className="flex items-center justify-between border-b pb-2 gap-2">
                            <h2 className="text-lg font-bold text-gray-800">Dados dos Documentos (PDF)</h2>
                            <button
                                type="button"
                                onClick={handleResetDocDefaults}
                                className="text-xs font-semibold text-blue-600 hover:underline shrink-0"
                            >
                                Restaurar Padrão
                            </button>
                        </div>
                        <p className="text-xs text-gray-500">
                            Essas informações aparecem automaticamente na sua Declaração de Matrícula e demais documentos em PDF em <strong>Meus Documentos</strong>.
                        </p>

                        <button
                            type="button"
                            onClick={handleAutoFillFakeDocs}
                            className="w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2"
                        >
                            <SparklesIcon className="w-4 h-4 text-amber-600" />
                            Preencher Automático (Dados Fakes)
                        </button>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {(
                                [
                                    { field: 'rg', label: 'RG', placeholder: 'Ex: 12.345.678-9 ou /' },
                                    { field: 'cpf', label: 'CPF', placeholder: '000.000.000-00' },
                                    { field: 'matricula', label: 'Matrícula', placeholder: '44152676' },
                                    { field: 'semestreModulo', label: 'Semestre / Módulo', placeholder: '1º semestre/módulo' },
                                    { field: 'anoSemestreLetivo', label: 'Ano / Semestre Letivo', placeholder: '2026/2' },
                                    { field: 'regime', label: 'Regime', placeholder: 'semestral' },
                                    { field: 'periodoInicio', label: 'Início do Período Letivo', placeholder: '01/07/2026' },
                                    { field: 'periodoFim', label: 'Término do Período Letivo', placeholder: '20/12/2026' },
                                ] as const
                            ).map(({ field, label, placeholder }) => (
                                <div key={field}>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-sm font-medium text-gray-600">{label}</label>
                                        <button
                                            type="button"
                                            onClick={() => handleGenerateSingleField(field)}
                                            className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                            title={`Gerar ${label} aleatório`}
                                        >
                                            <ArrowPathIcon className="w-3 h-3" />
                                            Gerar
                                        </button>
                                    </div>
                                    <input
                                        name={field}
                                        value={docForm[field] as string}
                                        onChange={handleDocFieldChange}
                                        className={inputClasses}
                                        placeholder={placeholder}
                                    />
                                </div>
                            ))}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-sm font-medium text-gray-600">Modalidade</label>
                                <button
                                    type="button"
                                    onClick={() => handleGenerateSingleField('modalidade')}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                >
                                    <ArrowPathIcon className="w-3 h-3" />
                                    Gerar
                                </button>
                            </div>
                            <input name="modalidade" value={docForm.modalidade} onChange={handleDocFieldChange} className={inputClasses} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {(
                                [
                                    { field: 'poloCidade', label: 'Cidade do Polo', placeholder: 'GUARULHOS/SP' },
                                    { field: 'localEmissao', label: 'Local de Emissão', placeholder: 'Indaial/SC' },
                                    { field: 'cargaHoraria', label: 'Carga Horária', placeholder: '2025 horas' },
                                    { field: 'duracao', label: 'Duração do Curso', placeholder: '5 semestres' },
                                    { field: 'cursoEntrada', label: 'Entrada no Curso', placeholder: '08/2026' },
                                    { field: 'cursoConclusao', label: 'Finalização (Ano/Data)', placeholder: '02/2029' },
                                ] as const
                            ).map(({ field, label, placeholder }) => (
                                <div key={field}>
                                    <div className="flex items-center justify-between mb-1">
                                        <label className="text-sm font-medium text-gray-600">{label}</label>
                                        <button
                                            type="button"
                                            onClick={() => handleGenerateSingleField(field)}
                                            className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                            title={`Gerar ${label} aleatório`}
                                        >
                                            <ArrowPathIcon className="w-3 h-3" />
                                            Gerar
                                        </button>
                                    </div>
                                    <input
                                        name={field}
                                        value={docForm[field] as string}
                                        onChange={handleDocFieldChange}
                                        className={inputClasses}
                                        placeholder={placeholder}
                                    />
                                </div>
                            ))}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="text-sm font-medium text-gray-600">Resolução MEC / Reconhecimento</label>
                                <button
                                    type="button"
                                    onClick={() => handleGenerateSingleField('resolucaoMec')}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                >
                                    <ArrowPathIcon className="w-3 h-3" />
                                    Gerar
                                </button>
                            </div>
                            <textarea name="resolucaoMec" value={docForm.resolucaoMec} onChange={handleDocFieldChange} rows={2} className={inputClasses} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="text-sm font-medium text-gray-600">Assinante (ICP-Brasil)</label>
                                    <button
                                        type="button"
                                        onClick={() => handleGenerateSingleField('assinanteNome')}
                                        className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                    >
                                        <ArrowPathIcon className="w-3 h-3" />
                                        Gerar
                                    </button>
                                </div>
                                <input name="assinanteNome" value={docForm.assinanteNome} onChange={handleDocFieldChange} className={inputClasses} />
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="text-sm font-medium text-gray-600">CPF do Assinante</label>
                                    <button
                                        type="button"
                                        onClick={() => handleGenerateSingleField('assinanteCpf')}
                                        className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                    >
                                        <ArrowPathIcon className="w-3 h-3" />
                                        Gerar
                                    </button>
                                </div>
                                <input name="assinanteCpf" value={docForm.assinanteCpf} onChange={handleDocFieldChange} className={inputClasses} />
                            </div>
                        </div>

                        <div className="pt-2 space-y-3">
                            <div className="flex items-center justify-between border-b pb-1.5">
                                <h3 className="text-sm font-bold text-gray-800">Cronograma de Disciplinas</h3>
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => handleGenerateSingleField('disciplinas')}
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md transition"
                                    >
                                        <ArrowPathIcon className="w-3 h-3" />
                                        Gerar Disciplinas
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleAddDiscipline}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
                                >
                                    <PlusIcon className="w-4 h-4" />
                                    Adicionar
                                </button>
                                </div>
                            </div>
                            {docForm.disciplinas.map((disc, idx) => (
                                <div key={idx} className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-gray-600">Disciplina #{idx + 1}</span>
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveDiscipline(idx)}
                                            className="text-red-500 hover:text-red-700 p-1"
                                            title="Remover disciplina"
                                        >
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <input
                                        value={disc.nome}
                                        onChange={(e) => handleDisciplineChange(idx, 'nome', e.target.value)}
                                        placeholder="Nome da disciplina, código e horário"
                                        className="w-full p-2 text-xs border border-gray-300 rounded-lg bg-white"
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                        <input
                                            value={disc.inicio}
                                            onChange={(e) => handleDisciplineChange(idx, 'inicio', e.target.value)}
                                            placeholder="Início (DD/MM/AAAA)"
                                            className="w-full p-2 text-xs border border-gray-300 rounded-lg bg-white"
                                        />
                                        <input
                                            value={disc.termino}
                                            onChange={(e) => handleDisciplineChange(idx, 'termino', e.target.value)}
                                            placeholder="Término (DD/MM/AAAA)"
                                            className="w-full p-2 text-xs border border-gray-300 rounded-lg bg-white"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 pt-2">
                            <button type="submit" disabled={docLoading} className="flex-1 bg-[var(--primary)] text-[var(--on-primary)] font-bold p-3 rounded-lg hover:opacity-90 disabled:opacity-70">
                                {docLoading ? 'Salvando...' : 'Salvar Dados dos Documentos'}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/documents')}
                                className="px-4 py-3 bg-gray-100 text-gray-700 font-bold rounded-lg hover:bg-gray-200 text-sm"
                            >
                                Ir para Documentos
                            </button>
                        </div>
                    </form>
                ) : (
                    /* Password Change Form */
                    <form onSubmit={handlePasswordChange} className="p-6 space-y-4 bg-white rounded-2xl shadow-md">
                        <h2 className="text-lg font-bold text-gray-800 border-b pb-2">Alterar Senha</h2>
                        <p className="text-xs text-gray-500 -mt-1">A senha é alterada separadamente dos dados do perfil e entra em vigor imediatamente.</p>
                        {passwordError && <p className="text-red-500 text-sm text-center bg-red-100 p-3 rounded-lg">{passwordError}</p>}
                        {passwordSuccess && <p className="text-green-600 text-sm text-center bg-green-100 p-3 rounded-lg">{passwordSuccess}</p>}
                        
                        <div>
                            <label className={labelClasses}>Nova Senha</label>
                            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Confirmar Nova Senha</label>
                            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClasses} required />
                        </div>
                        <button type="submit" disabled={passwordLoading} className="w-full mt-2 bg-gray-700 text-white font-bold p-3 rounded-lg hover:bg-gray-800 disabled:bg-gray-400 flex items-center justify-center gap-2">
                             {passwordLoading && <ArrowPathIcon className="w-5 h-5 animate-spin"/>}
                            {passwordLoading ? 'Alterando...' : 'Confirmar Nova Senha'}
                        </button>
                    </form>
                )}
            </main>
        </div>
    );
};

export default EditProfile;