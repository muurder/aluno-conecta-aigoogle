import React from 'react';
import type { UniversityName } from './types';
import {
    AcademicCapIcon,
    AdjustmentsHorizontalIcon,
    ArchiveBoxIcon,
    BeakerIcon,
    BriefcaseIcon,
    BuildingLibraryIcon,
    BuildingOffice2Icon,
    CalculatorIcon,
    ChartBarIcon,
    ChatBubbleLeftRightIcon,
    CodeBracketIcon,
    ComputerDesktopIcon,
    CpuChipIcon,
    CurrencyDollarIcon,
    DocumentTextIcon,
    GlobeAltIcon,
    HeartIcon,
    HomeModernIcon,
    LightBulbIcon,
    MapIcon,
    MicrophoneIcon,
    PaintBrushIcon,
    ScaleIcon,
    TrophyIcon,
    UsersIcon,
    WrenchScrewdriverIcon
} from '@heroicons/react/24/outline';

export const UNIVERSITY_LOGOS: Record<UniversityName, string> = {
    "Anhanguera": "/logos/anhanguera.svg",
    "Anhembi Morumbi": "/logos/anhembimorumbi.svg",
    "Estacio": "/logos/estacio.svg",
    "FGV": "/logos/fgv.svg",
    "FIAP": "/logos/fiap.svg",
    "Fiesp": "/logos/fiesp.svg",
    "FMU": "/logos/fmu.svg",
    "Impacta": "/logos/impacta.svg",
    "Mackenzie": "/logos/mackenzie.svg",
    "PUC-SP": "/logos/pucsp.svg",
    "São Judas": "/logos/saojudas.svg",
    "SENAC": "/logos/senac.svg",
    "Uniasselvi": "/logos/uniasselvi.svg",
    "Unicid": "/logos/unicid.svg",
    "Unicsul": "/logos/unicsul.svg",
    "Unifesp": "/logos/unifesp.svg",
    "UNINOVE": "/logos/uninove.svg",
    "UNIP": "/logos/unip.svg",
    "USP": "/logos/usp.svg"
};

export const UNIVERSITY_DETAILS: Record<UniversityName, { domain: string; campuses: string[] }> = {
    "Anhanguera": { domain: "anhanguera.edu.br", campuses: ["Santana", "Taboão", "Guarulhos", "Osasco"] },
    "Anhembi Morumbi": { domain: "anhembi.br", campuses: ["Mooca", "Vila Olímpia", "Santo Amaro", "Paulista"] },
    "Estacio": { domain: "estacio.br", campuses: ["Conceição", "Jabaquara", "Barra Funda", "Tatuapé"] },
    "FGV": { domain: "fgv.br", campuses: ["Paulista", "Bela Vista"] },
    "FIAP": { domain: "fiap.com.br", campuses: ["Aclimação", "Paulista", "Vila Olímpia"] },
    "Fiesp": { domain: "fiesp.com.br", campuses: ["Paulista"] },
    "FMU": { domain: "fmu.br", campuses: ["Santo Amaro", "Liberdade", "Vila Mariana"] },
    "Impacta": { domain: "impacta.edu.br", campuses: ["Barra Funda", "Paulista"] },
    "Mackenzie": { domain: "mackenzie.br", campuses: ["Higienópolis", "Alphaville", "Campinas"] },
    "PUC-SP": { domain: "pucsp.br", campuses: ["Perdizes", "Consolação", "Sorocaba"] },
    "São Judas": { domain: "saojudas.br", campuses: ["Mooca", "Paulista", "Butantã"] },
    "SENAC": { domain: "sp.senac.br", campuses: ["Santo Amaro", "Lapa Scipião", "Aclimação"] },
    "Uniasselvi": { domain: "aluno.uniasselvi.com.br", campuses: ["Polo Pimentas", "Polo Paulista", "Polo Santo Amaro", "Polo Tatuapé", "Polo Santana", "EAD Digital"] },
    "Unicid": { domain: "cs.unicid.edu.br", campuses: ["Tatuapé", "Pinheiros", "Vila Maria", "Santo Amaro"] },
    "Unicsul": { domain: "unicsul.br", campuses: ["Liberdade", "Santo Amaro", "São Miguel Paulista", "Paulista"] },
    "Unifesp": { domain: "unifesp.br", campuses: ["Diadema", "Guarulhos", "São José dos Campos"] },
    "UNINOVE": { domain: "uninove.br", campuses: ["Memorial", "Vergueiro", "Vila Maria", "Santo Amaro"] },
    "UNIP": { domain: "unip.br", campuses: ["Paulista", "Tatuapé", "Vergueiro", "Alphaville", "Marquês"] },
    "USP": { domain: "usp.br", campuses: ["Butantã", "Leste", "São Francisco"] }
};

export const COURSE_LIST: string[] = [
    // Graduação
    "Administração", "Análise e Desenvolvimento de Sistemas", "Arquitetura e Urbanismo",
    "Biblioteconomia", "Biomedicina", "Ciência de Dados", "Ciências Contábeis",
    "Ciências da Computação", "Comunicação Social", "Design", "Design de Interiores", "Direito", "Educação Física",
    "Enfermagem", "Engenharia Civil", "Engenharia de Computação", "Engenharia de Produção",
    "Engenharia Elétrica", "Engenharia Mecânica", "Farmácia", "Fisioterapia", "Fonoaudiologia",
    "Gastronomia", "Geografia", "História", "Inteligência Artificial e Machine Learning", "Jornalismo", "Logística", "Marketing",
    "Medicina Veterinária", "Nutrição", "Odontologia", "Paisagismo", "Pedagogia", "Psicologia",
    "Publicidade e Propaganda", "Relações Internacionais", "Serviço Social",
    "Sistemas de Informação", "Turismo",
    // Pós-graduação
    "MBA em Gestão de Projetos", "MBA em Data Science & Analytics", "MBA em Engenharia de Software",
    "MBA em UX/UI & Product Design", "MBA em Marketing Digital & Growth", "MBA em Finanças, Controladoria e Auditoria",
    "MBA em Logística & Supply Chain", "MBA em Gestão de Pessoas & Liderança",
    "Especialização em Direito Digital e LGPD", "Especialização em Direito Tributário",
    "Especialização em Docência no Ensino Superior", "Especialização em Psicologia Organizacional",
    "Especialização em Enfermagem em UTI", "Especialização em Fisioterapia Traumato-Ortopédica",
    "Especialização em Arquitetura da Paisagem", "Especialização em Design de Interiores",
    "Especialização em Nutrição Clínica", "Especialização em Implantodontia (Odontologia)"
];


// Maps course names to specific Heroicons for a more personalized UI
export const COURSE_ICONS: Record<string, React.ReactNode> = {
    "Default": <AcademicCapIcon className="w-6 h-6" />,
    "Administração": <BriefcaseIcon className="w-6 h-6" />,
    "Análise e Desenvolvimento de Sistemas": <CodeBracketIcon className="w-6 h-6" />,
    "Arquitetura e Urbanismo": <HomeModernIcon className="w-6 h-6" />,
    "Biblioteconomia": <BuildingLibraryIcon className="w-6 h-6" />,
    "Biomedicina": <BeakerIcon className="w-6 h-6" />,
    "Ciência de Dados": <ChartBarIcon className="w-6 h-6" />,
    "Ciências Contábeis": <CalculatorIcon className="w-6 h-6" />,
    "Ciências da Computação": <ComputerDesktopIcon className="w-6 h-6" />,
    "Comunicação Social": <ChatBubbleLeftRightIcon className="w-6 h-6" />,
    "Design": <PaintBrushIcon className="w-6 h-6" />,
    "Design de Interiores": <HomeModernIcon className="w-6 h-6" />,
    "Direito": <ScaleIcon className="w-6 h-6" />,
    "Educação Física": <TrophyIcon className="w-6 h-6" />,
    "Enfermagem": <HeartIcon className="w-6 h-6" />,
    "Engenharia Civil": <BuildingOffice2Icon className="w-6 h-6" />,
    "Engenharia de Computação": <ComputerDesktopIcon className="w-6 h-6" />,
    "Engenharia de Produção": <AdjustmentsHorizontalIcon className="w-6 h-6" />,
    "Engenharia Elétrica": <LightBulbIcon className="w-6 h-6" />,
    "Engenharia Mecânica": <WrenchScrewdriverIcon className="w-6 h-6" />,
    "Farmácia": <BeakerIcon className="w-6 h-6" />,
    "Fisioterapia": <HeartIcon className="w-6 h-6" />,
    "Fonoaudiologia": <MicrophoneIcon className="w-6 h-6" />,
    "Gastronomia": <BeakerIcon className="w-6 h-6" />,
    "Geografia": <MapIcon className="w-6 h-6" />,
    "História": <ArchiveBoxIcon className="w-6 h-6" />,
    "Inteligência Artificial e Machine Learning": <CpuChipIcon className="w-6 h-6" />,
    "Jornalismo": <DocumentTextIcon className="w-6 h-6" />,
    "Logística": <ArchiveBoxIcon className="w-6 h-6" />,
    "Marketing": <CurrencyDollarIcon className="w-6 h-6" />,
    "Medicina Veterinária": <HeartIcon className="w-6 h-6" />,
    "Nutrição": <HeartIcon className="w-6 h-6" />,
    "Odontologia": <UsersIcon className="w-6 h-6" />,
    "Paisagismo": <MapIcon className="w-6 h-6" />,
    "Pedagogia": <AcademicCapIcon className="w-6 h-6" />,
    "Psicologia": <UsersIcon className="w-6 h-6" />,
    "Publicidade e Propaganda": <ChatBubbleLeftRightIcon className="w-6 h-6" />,
    "Relações Internacionais": <GlobeAltIcon className="w-6 h-6" />,
    "Serviço Social": <UsersIcon className="w-6 h-6" />,
    "Sistemas de Informação": <ComputerDesktopIcon className="w-6 h-6" />,
    "Turismo": <MapIcon className="w-6 h-6" />,
    // Pós-graduação Icons
    "MBA em Gestão de Projetos": <BriefcaseIcon className="w-6 h-6" />,
    "MBA em Data Science & Analytics": <ChartBarIcon className="w-6 h-6" />,
    "MBA em Engenharia de Software": <CodeBracketIcon className="w-6 h-6" />,
    "MBA em UX/UI & Product Design": <PaintBrushIcon className="w-6 h-6" />,
    "MBA em Marketing Digital & Growth": <CurrencyDollarIcon className="w-6 h-6" />,
    "MBA em Finanças, Controladoria e Auditoria": <CalculatorIcon className="w-6 h-6" />,
    "MBA em Logística & Supply Chain": <ArchiveBoxIcon className="w-6 h-6" />,
    "MBA em Gestão de Pessoas & Liderança": <UsersIcon className="w-6 h-6" />,
    "Especialização em Direito Digital e LGPD": <ScaleIcon className="w-6 h-6" />,
    "Especialização em Direito Tributário": <ScaleIcon className="w-6 h-6" />,
    "Especialização em Docência no Ensino Superior": <AcademicCapIcon className="w-6 h-6" />,
    "Especialização em Psicologia Organizacional": <UsersIcon className="w-6 h-6" />,
    "Especialização em Enfermagem em UTI": <HeartIcon className="w-6 h-6" />,
    "Especialização em Fisioterapia Traumato-Ortopédica": <HeartIcon className="w-6 h-6" />,
    "Especialização em Arquitetura da Paisagem": <HomeModernIcon className="w-6 h-6" />,
    "Especialização em Design de Interiores": <HomeModernIcon className="w-6 h-6" />,
    "Especialização em Nutrição Clínica": <HeartIcon className="w-6 h-6" />,
    "Especialização em Implantodontia (Odontologia)": <UsersIcon className="w-6 h-6" />,
};

export const COURSE_SUBJECTS: Record<string, string[]> = {
    "Análise e Desenvolvimento de Sistemas": [
        "Algoritmos e Estruturas de Dados",
        "Engenharia de Software",
        "Banco de Dados",
        "Desenvolvimento Web e Mobile",
        "Programação Orientada a Objetos",
        "Segurança da Informação"
    ],
    "Ciência da Computação": [
        "Cálculo Diferencial e Integral",
        "Inteligência Artificial",
        "Teoria da Computação",
        "Sistemas Operacionais",
        "Redes de Computadores",
        "Compiladores"
    ],
    "Ciências da Computação": [
        "Cálculo Diferencial e Integral",
        "Inteligência Artificial",
        "Teoria da Computação",
        "Sistemas Operacionais",
        "Redes de Computadores",
        "Compiladores"
    ],
    "Direito": [
        "Direito Constitucional",
        "Direito Civil e Processual Civil",
        "Direito Penal e Processual Penal",
        "Direito do Trabalho",
        "Direito Administrativo",
        "Filosofia do Direito"
    ],
    "Administração": [
        "Teoria Geral da Administração",
        "Gestão Financeira e Orçamentária",
        "Comportamento Organizacional",
        "Planejamento Estratégico",
        "Marketing e Comunicação",
        "Gestão de Pessoas"
    ],
    "Engenharia de Computação": [
        "Circuitos Digitais e Eletrônica",
        "Arquitetura de Computadores",
        "Sistemas Embarcados",
        "Processamento Digital de Sinais",
        "Redes e Comunicações Industriais",
        "Física Geral e Experimental"
    ],
    "Design": [
        "Design Gráfico e Editorial",
        "História do Design",
        "Ergonomia e Usabilidade",
        "Design de Interfaces (UI)",
        "Processos Criativos e Metodologia",
        "Teoria das Cores e Semiótica"
    ],
    "Inteligência Artificial e Machine Learning": [
        "Fundamentos de Inteligência Artificial",
        "Machine Learning Supervisionado e Não Supervisionado",
        "Redes Neurais Artificiais e Deep Learning",
        "Processamento de Linguagem Natural (NLP)",
        "Visão Computacional e Reconhecimento de Padrões",
        "Python para Ciência de Dados e MLOps"
    ],
    "Default": [
        "Metodologia Científica",
        "Ética e Cidadania",
        "Comunicação e Expressão",
        "Projeto Multidisciplinar",
        "Inovação e Empreendedorismo",
        "Lógica e Resolução de Problemas"
    ]
};
