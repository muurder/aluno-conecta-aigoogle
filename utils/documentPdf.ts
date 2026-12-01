import { jsPDF } from 'jspdf';
import type { User, UserDocumentData, DocumentSubjectItem } from '../types';
import { COURSE_SUBJECTS, UNIVERSITY_DETAILS, UNIVERSITY_LOGOS } from '../constants';

const DEFAULT_AI_SUBJECTS: DocumentSubjectItem[] = [
  {
    nome: 'Imersão Profissional: Carreira e Sucesso (SEAD_020_0001) FLN9226841 (2-Segunda - Noturno no horário das 20:30:00 às 22:00:00)',
    inicio: '15/02/2027',
    termino: '03/07/2027',
  },
  {
    nome: 'Lógica e Técnicas de Programação (SEAD_080_0145) FLN9226844 (2-Segunda - Noturno no horário das 20:30:00 às 22:00:00)',
    inicio: '26/04/2027',
    termino: '10/07/2027',
  },
  {
    nome: 'Inteligência Artificial e Empreendedorismo Criativo (SEAD_080_0673) FLN9226842 (2-Segunda - Noturno no horário das 20:30:00 às 22:00:00)',
    inicio: '08/02/2027',
    termino: '01/05/2027',
  },
  {
    nome: 'Matemática Aplicada à Big Data (SEAD_080_0190) FLN9263272 (5-Quinta - Noturno no horário das 20:30:00 às 22:00:00)',
    inicio: '29/04/2027',
    termino: '10/07/2027',
  },
  {
    nome: 'Programação para Big Data (SEAD_080_0447) FLN9263271 (5-Quinta - Noturno no horário das 20:30:00 às 22:00:00)',
    inicio: '11/02/2027',
    termino: '01/05/2027',
  },
];

const UNIVERSITY_INSTITUTIONAL_META: Record<
  string,
  { razaoSocial: string; portaria: string; endereco: string; fone: string; validador: string; local: string }
> = {
  Uniasselvi: {
    razaoSocial: 'CENTRO UNIVERSITÁRIO LEONARDO DA VINCI — SOCIEDADE EDUCACIONAL LEONARDO DA VINCI S/S LTDA',
    portaria: 'Recredenciado pela Portaria nº 876, de 28 de novembro de 2025, publicada no DOU de 01/12/2025.',
    endereco: 'Rua Doutor Pedrinho, Nº 79 - Bairro Rio Morto - CEP 89082-262 - Indaial/SC',
    fone: 'Fone: (47) 3281-9000',
    validador: 'validador.vitru.com.br',
    local: 'Indaial/SC',
  },
};

function inferCourseMetadata(courseName?: string): { cargaHoraria: string; duracao: string; degreePrefix: string } {
  const c = (courseName || '').toLowerCase();
  if (c.includes('mba') || c.includes('especialização') || c.includes('pós')) {
    return {
      cargaHoraria: '360 horas',
      duracao: '2 semestres',
      degreePrefix: 'Curso de Pós-Graduação Lato Sensu em',
    };
  }
  if (
    c.includes('inteligência artificial') ||
    c.includes('análise e desenvolvimento') ||
    c.includes('ciência de dados') ||
    c.includes('gastronomia') ||
    c.includes('logística') ||
    c.includes('marketing') ||
    c.includes('design de interiores')
  ) {
    return {
      cargaHoraria: '2025 horas',
      duracao: '5 semestres',
      degreePrefix: 'Curso Superior de Tecnologia em',
    };
  }
  if (c.includes('engenharia') || c.includes('direito') || c.includes('medicina') || c.includes('arquitetura') || c.includes('psicologia')) {
    return {
      cargaHoraria: '3600 horas',
      duracao: '10 semestres',
      degreePrefix: 'Curso de Graduação em',
    };
  }
  return {
    cargaHoraria: '3200 horas',
    duracao: '8 semestres',
    degreePrefix: 'Curso de Graduação em',
  };
}

function getCourseEntryAndCompletion(duracaoStr: string): {
  entryDate: Date;
  endSemesterDate: Date;
  cursoEntrada: string;
  cursoConclusao: string;
  anoSemestreLetivo: string;
  periodoInicio: string;
  periodoFim: string;
} {
  const now = new Date();
  const entryDate = new Date(now.getFullYear(), now.getMonth() - 4, 1);
  const entryMonth = String(entryDate.getMonth() + 1).padStart(2, '0');
  const entryYear = entryDate.getFullYear();
  const entrySemester = entryDate.getMonth() < 6 ? 1 : 2;

  const endSemesterDate = new Date(entryDate.getFullYear(), entryDate.getMonth() + 4, 20);
  const endSemMonth = String(endSemesterDate.getMonth() + 1).padStart(2, '0');
  const endSemYear = endSemesterDate.getFullYear();
  const endSemLastDay = new Date(endSemYear, endSemesterDate.getMonth() + 1, 0).getDate();

  const semesters = parseInt(duracaoStr, 10) || 5;
  const gradDate = new Date(entryDate.getFullYear(), entryDate.getMonth() + semesters * 6, 1);
  const gradMonth = String(gradDate.getMonth() + 1).padStart(2, '0');
  const gradYear = gradDate.getFullYear();

  return {
    entryDate,
    endSemesterDate,
    cursoEntrada: `${entryMonth}/${entryYear}`,
    cursoConclusao: `${gradMonth}/${gradYear}`,
    anoSemestreLetivo: `${entryYear}/${entrySemester}`,
    periodoInicio: `01/${entryMonth}/${entryYear}`,
    periodoFim: `${String(endSemLastDay).padStart(2, '0')}/${endSemMonth}/${endSemYear}`,
  };
}

function buildCourseSubjects(courseName?: string, randomize = false): DocumentSubjectItem[] {
  const { entryDate, endSemesterDate } = getCourseEntryAndCompletion('5');
  const startMonth = String(entryDate.getMonth() + 1).padStart(2, '0');
  const startYear = entryDate.getFullYear();
  const endMonth = String(endSemesterDate.getMonth() + 1).padStart(2, '0');
  const endYear = endSemesterDate.getFullYear();

  const courseKey = Object.keys(COURSE_SUBJECTS).find(
    (key) => key.toLowerCase() === (courseName || '').toLowerCase()
  );
  const rawList = courseKey ? COURSE_SUBJECTS[courseKey] : COURSE_SUBJECTS['Default'];
  const days = ['2-Segunda', '3-Terça', '4-Quarta', '5-Quinta', '6-Sexta'];
  const shifts = [
    'Noturno no horário das 20:30:00 às 22:00:00',
    'Noturno no horário das 19:30:00 às 22:00:00',
    'Matutino no horário das 08:00:00 às 10:30:00',
  ];

  return rawList.slice(0, 5).map((name, idx) => {
    const codeSuffix = randomize ? Math.floor(1000 + Math.random() * 8999) : `01${idx + 1}`;
    const turma = randomize ? `FLN${Math.floor(1000000 + Math.random() * 8999999)}` : `FLN922684${idx + 1}`;
    const shift = randomize ? shifts[Math.floor(Math.random() * shifts.length)] : shifts[0];
    const startDay = String(randomize ? Math.floor(Math.random() * 15) + 5 : 10 + idx * 2).padStart(2, '0');
    const endDay = String(randomize ? Math.floor(Math.random() * 15) + 10 : 12 + idx * 2).padStart(2, '0');

    return {
      nome: `${name} (SEAD_080_${codeSuffix}) ${turma} (${days[idx % days.length]} - ${shift})`,
      inicio: `${startDay}/${startMonth}/${startYear}`,
      termino: `${endDay}/${endMonth}/${endYear}`,
    };
  });
}

function inferPoloCity(campus?: string): string {
  const c = (campus || '').trim();
  if (!c) return 'SÃO PAULO/SP';
  if (c.toLowerCase().includes('pimentas') || c.toLowerCase().includes('guarulhos')) {
    return 'GUARULHOS/SP';
  }
  if (c.toLowerCase().includes('diadema')) return 'DIADEMA/SP';
  if (c.toLowerCase().includes('osasco')) return 'OSASCO/SP';
  if (c.toLowerCase().includes('campos')) return 'SÃO JOSÉ DOS CAMPOS/SP';
  return `${c.replace(/^polo\s+/i, '').toUpperCase()}/SP`;
}

export function getDefaultDocumentData(user: Partial<User>): Required<UserDocumentData> {
  const saved = user.documentData || {};
  const meta = inferCourseMetadata(user.course);
  const instMeta = user.university ? UNIVERSITY_INSTITUTIONAL_META[user.university] : undefined;
  const {
    cursoEntrada,
    cursoConclusao,
    anoSemestreLetivo,
    periodoInicio,
    periodoFim,
  } = getCourseEntryAndCompletion(saved.duracao || meta.duracao);

  return {
    rg: saved.rg ?? '/',
    cpf: saved.cpf ?? '000.000.000-00',
    matricula: saved.matricula || user.rgm || '44152676',
    semestreModulo: saved.semestreModulo || '1º semestre/módulo',
    anoSemestreLetivo: saved.anoSemestreLetivo || anoSemestreLetivo,
    periodoInicio: saved.periodoInicio || periodoInicio,
    periodoFim: saved.periodoFim || periodoFim,
    regime: saved.regime || 'semestral',
    modalidade: saved.modalidade || 'Ensino a Distância / Semipresencial-flex',
    poloCidade: saved.poloCidade || inferPoloCity(user.campus),
    cargaHoraria: saved.cargaHoraria || meta.cargaHoraria,
    duracao: saved.duracao || meta.duracao,
    cursoEntrada: saved.cursoEntrada || cursoEntrada,
    cursoConclusao: saved.cursoConclusao || cursoConclusao,
    resolucaoMec:
      saved.resolucaoMec ||
      'Resolução MEC nº 414 de 24/08/2026, publicada no D.O.U nº 160, Seção 1, Pág. 84-85 de 25/08/2026',
    localEmissao: saved.localEmissao || instMeta?.local || 'São Paulo/SP',
    assinanteNome: saved.assinanteNome || 'Rodrigo Murched Botelho',
    assinanteCpf: saved.assinanteCpf || '370.667.348-74',
    disciplinas:
      saved.disciplinas && saved.disciplinas.length > 0
        ? saved.disciplinas
        : buildCourseSubjects(user.course, false),
  };
}

function randomDigits(count: number): string {
  return Array.from({ length: count }, () => Math.floor(Math.random() * 10)).join('');
}

function generateValidFormatCpf(): string {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const calc = (base: number[]) => {
    const sum = base.reduce((acc, v, i) => acc + v * (base.length + 1 - i), 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const d1 = calc(n);
  const d2 = calc([...n, d1]);
  const full = [...n, d1, d2].join('');
  return `${full.slice(0, 3)}.${full.slice(3, 6)}.${full.slice(6, 9)}-${full.slice(9, 11)}`;
}

export function generateFakeDocumentData(user: Partial<User>): Required<UserDocumentData> {
  const meta = inferCourseMetadata(user.course);
  const instMeta = user.university ? UNIVERSITY_INSTITUTIONAL_META[user.university] : undefined;
  const { entryDate, cursoEntrada, cursoConclusao } = getCourseEntryAndCompletion(meta.duracao);
  const entryYear = entryDate.getFullYear();
  const currentSemester = entryDate.getMonth() < 6 ? 1 : 2;
  const signers = [
    { nome: 'Rodrigo Murched Botelho', cpf: '370.667.348-74' },
    { nome: 'Mariana Albuquerque Souza', cpf: '284.915.630-12' },
    { nome: 'Carlos Eduardo Vasconcelos', cpf: '419.502.771-80' },
    { nome: 'Fernanda Cristina Oliveira', cpf: '152.849.304-55' },
  ];
  const signer = signers[Math.floor(Math.random() * signers.length)];
  const modalities = [
    'Ensino a Distância / Semipresencial-flex',
    'Presencial',
    'Semipresencial',
  ];
  const regimes = ['semestral', 'modular', 'anual'];
  const cities = [inferPoloCity(user.campus), 'GUARULHOS/SP', 'SÃO PAULO/SP', 'OSASCO/SP'];
  const locais = [instMeta?.local || 'São Paulo/SP', 'Indaial/SC', 'São Paulo/SP', 'Campinas/SP'];
  const periodPair =
    currentSemester === 1
      ? { ini: `01/01/${entryYear}`, fim: `30/06/${entryYear}` }
      : { ini: `01/07/${entryYear}`, fim: `20/12/${entryYear}` };

  return {
    rg: `${randomDigits(2)}.${randomDigits(3)}.${randomDigits(3)}-${Math.floor(Math.random() * 9)}`,
    cpf: generateValidFormatCpf(),
    matricula: randomDigits(8),
    semestreModulo: `${Math.floor(Math.random() * 4) + 1}º semestre/módulo`,
    anoSemestreLetivo: `${entryYear}/${currentSemester}`,
    periodoInicio: periodPair.ini,
    periodoFim: periodPair.fim,
    regime: regimes[Math.floor(Math.random() * regimes.length)],
    modalidade: modalities[Math.floor(Math.random() * modalities.length)],
    poloCidade: cities[Math.floor(Math.random() * cities.length)],
    cargaHoraria: meta.cargaHoraria,
    duracao: meta.duracao,
    cursoEntrada,
    cursoConclusao,
    resolucaoMec: `Resolução MEC nº ${Math.floor(300 + Math.random() * 290)} de ${String(Math.floor(10 + Math.random() * 18))}/08/${entryYear}, publicada no D.O.U nº ${Math.floor(120 + Math.random() * 80)}, Seção 1, Pág. 84-85`,
    localEmissao: locais[Math.floor(Math.random() * locais.length)],
    assinanteNome: signer.nome,
    assinanteCpf: signer.cpf,
    disciplinas: buildCourseSubjects(user.course, true),
  };
}

export function generateSingleDocumentField<K extends keyof UserDocumentData>(
  field: K,
  user: Partial<User>
): NonNullable<UserDocumentData[K]> {
  const full = generateFakeDocumentData(user);
  return full[field] as NonNullable<UserDocumentData[K]>;
}

async function fetchSvgAsPngDataUrl(svgPath: string): Promise<{ dataUrl: string; ratio: number }> {
  try {
    const res = await fetch(svgPath);
    if (!res.ok) return { dataUrl: '', ratio: 4 };
    const svgText = await res.text();
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    return await new Promise<{ dataUrl: string; ratio: number }>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const naturalW = img.naturalWidth || 400;
        const naturalH = img.naturalHeight || 100;
        const ratio = naturalW / naturalH;
        const targetW = 600;
        const targetH = Math.max(40, Math.round(targetW / ratio));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve({ dataUrl: canvas.toDataURL('image/png'), ratio });
        } else {
          resolve({ dataUrl: '', ratio });
        }
        URL.revokeObjectURL(svgUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        resolve({ dataUrl: '', ratio: 4 });
      };
      img.src = svgUrl;
    });
  } catch {
    return { dataUrl: '', ratio: 4 };
  }
}

function formatLongDatePtBr(dateStr: string): string {
  const months = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
  ];
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const year = parts[2];
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${day} de ${months[monthIdx]} de ${year}`;
    }
  }
  return dateStr;
}

export async function buildDocumentPdf(
  user: User,
  docType: string,
  authCode: string,
  dateStr: string,
  timeStr: string
): Promise<jsPDF> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const docData = getDefaultDocumentData(user);
  const courseMeta = inferCourseMetadata(user.course);
  const isUniasselvi =
    user.university?.trim().toLowerCase() === 'uniasselvi' ||
    user.theme?.trim().toLowerCase() === 'uniasselvi';

  const logoPath = user.university
    ? UNIVERSITY_LOGOS[user.university as keyof typeof UNIVERSITY_LOGOS]
    : '';
  const { dataUrl: logoPng, ratio: logoRatio } = logoPath
    ? await fetchSvgAsPngDataUrl(logoPath)
    : { dataUrl: '', ratio: 4 };

  const uniDomain =
    (user.university && UNIVERSITY_DETAILS[user.university]?.domain) || 'aluno.edu.br';

  // 1. TOP INSTITUTIONAL BANNER
  if (isUniasselvi) {
    pdf.setFillColor(255, 221, 0); // Official Uniasselvi Yellow #FFDD00
    pdf.rect(0, 0, pageWidth, 32, 'F');

    if (logoPng) {
      const h = 7.5;
      const w = Math.min(55, h * logoRatio);
      pdf.addImage(logoPng, 'PNG', 12, 9, w, h);
    } else {
      pdf.setTextColor(17, 17, 17);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.text('UNIASSELVI', 14, 18);
    }

    pdf.setTextColor(17, 17, 17);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.text('CENTRO UNIVERSITÁRIO LEONARDO DA VINCI', pageWidth - 12, 9, { align: 'right' });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.text('SOCIEDADE EDUCACIONAL LEONARDO DA VINCI S/S LTDA', pageWidth - 12, 13.5, { align: 'right' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.text('Recredenciado pela Portaria nº 876, de 28 de novembro de 2025, publicada no DOU', pageWidth - 12, 18, { align: 'right' });
    pdf.text('de 01 de dezembro de 2025, seção 1, página 98 a 99.', pageWidth - 12, 21.5, { align: 'right' });
    pdf.text('Rua Doutor Pedrinho, Nº 79 - Bairro Rio Morto - CEP 89082-262 - Indaial/SC', pageWidth - 12, 25.5, { align: 'right' });
    pdf.text('Fone: (47) 3281-9000', pageWidth - 12, 29, { align: 'right' });
  } else {
    pdf.setFillColor(241, 245, 249);
    pdf.rect(0, 0, pageWidth, 32, 'F');
    pdf.setDrawColor(203, 213, 225);
    pdf.line(0, 32, pageWidth, 32);

    if (logoPng) {
      const h = 13;
      const w = Math.min(48, h * logoRatio);
      pdf.addImage(logoPng, 'PNG', 12, (32 - h) / 2, w, h);
    }

    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text((user.university || 'INSTITUIÇÃO DE ENSINO').toUpperCase(), pageWidth - 12, 11, { align: 'right' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(71, 85, 105);
    pdf.text('SECRETARIA DE REGISTROS ACADÊMICOS E DEPARTAMENTO DE ENSINO', pageWidth - 12, 16.5, { align: 'right' });
    pdf.text(`Campus: ${user.campus || 'Principal'} | Polo: ${docData.poloCidade}`, pageWidth - 12, 21.5, { align: 'right' });
    pdf.text(`Portal Institucional: https://${uniDomain}`, pageWidth - 12, 26.5, { align: 'right' });
  }

  // 2. AUTHENTICATION BOX (LEFT) + EMISSION DATE (RIGHT)
  const authBoxX = 12;
  const authBoxY = 38;
  const authBoxW = 76;
  const authBoxH = 11;

  pdf.setFillColor(212, 214, 219);
  pdf.rect(authBoxX, authBoxY, authBoxW, authBoxH, 'F');

  pdf.setTextColor(17, 17, 17);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.text('Código de Autenticação', authBoxX + authBoxW / 2, authBoxY + 4.2, { align: 'center' });
  pdf.setFontSize(8);
  pdf.text(authCode, authBoxX + authBoxW / 2, authBoxY + 9, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.5);
  pdf.setTextColor(55, 65, 81);
  pdf.text(
    isUniasselvi
      ? 'Para verificação de autenticidade acesse o site validador.vitru.com.br na'
      : `Para verificação de autenticidade acesse ${uniDomain} na`,
    authBoxX + authBoxW / 2,
    authBoxY + 14.2,
    { align: 'center' }
  );
  pdf.text('opção verificar autenticidade de documentos.', authBoxX + authBoxW / 2, authBoxY + 17.5, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(17, 17, 17);
  pdf.text(`Data de Emissão: ${dateStr} - ${timeStr}`, pageWidth - 12, authBoxY + 3, { align: 'right' });

  // 3. DOCUMENT TITLE
  const titleLabel =
    docType === 'Atestado de Matrícula' ? 'DECLARAÇÃO DE MATRÍCULA' : docType.toUpperCase();
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13.5);
  pdf.setTextColor(17, 17, 17);
  pdf.text(titleLabel, pageWidth / 2, 69, { align: 'center' });

  // 4. DECLARATION BODY
  const marginX = 20;
  const maxTextW = pageWidth - marginX * 2;
  let cursorY = 80;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(24, 24, 27);

  if (docType === 'Declaração de Vínculo') {
    const p1 = `Declaramos para os devidos fins, que ${user.fullName}, RG nº ${docData.rg}, CPF nº ${docData.cpf} e matrícula nº ${docData.matricula}, possui vínculo acadêmico ativo no ${docData.semestreModulo} do ${courseMeta.degreePrefix} ${user.course} no ano/semestre letivo ${docData.anoSemestreLetivo}, compreendido entre ${docData.periodoInicio} e ${docData.periodoFim}, com ingresso em ${docData.cursoEntrada} e previsão de conclusão em ${docData.cursoConclusao}, em regime ${docData.regime}, na modalidade ${docData.modalidade}. Polo de Apoio Presencial com sede na cidade de ${docData.poloCidade}.`;
    const p1Lines = pdf.splitTextToSize(p1, maxTextW);
    pdf.text(p1Lines, marginX, cursorY, { align: 'justify', maxWidth: maxTextW });
    cursorY += p1Lines.length * 4.5 + 4;
  } else {
    const p1 = `Declaramos para os devidos fins, que ${user.fullName}, RG nº ${docData.rg}, CPF nº ${docData.cpf} e matrícula nº ${docData.matricula}, está regularmente matriculado(a) no ${docData.semestreModulo} do ${courseMeta.degreePrefix} ${user.course} no ano/semestre letivo ${docData.anoSemestreLetivo}, compreendido entre ${docData.periodoInicio} e ${docData.periodoFim} (ingresso em ${docData.cursoEntrada} e previsão de conclusão em ${docData.cursoConclusao}), em regime ${docData.regime}, na modalidade ${docData.modalidade}. Polo de Apoio Presencial com sede na cidade de ${docData.poloCidade}.`;
    const p1Lines = pdf.splitTextToSize(p1, maxTextW);
    pdf.text(p1Lines, marginX, cursorY, { align: 'justify', maxWidth: maxTextW });
    cursorY += p1Lines.length * 4.5 + 3.5;

    const p2 =
      'Fazem parte do critério de avaliação as atividades acadêmicas, atividades de estudo programado e avaliações, além das atividades complementares. A avaliação do rendimento escolar é realizada por disciplinas, incidindo sobre a frequência, que deve ser de, no mínimo, 75% e a nota de aproveitamento, igual ou superior a 7,0 (sete).';
    const p2Lines = pdf.splitTextToSize(p2, maxTextW);
    pdf.text(p2Lines, marginX, cursorY, { align: 'justify', maxWidth: maxTextW });
    cursorY += p2Lines.length * 4.5 + 3.5;

    const p3 = 'Declaramos, ainda, que os encontros ocorrem conforme cronograma das disciplinas abaixo relacionadas.';
    const p3Lines = pdf.splitTextToSize(p3, maxTextW);
    pdf.text(p3Lines, marginX, cursorY);
    cursorY += p3Lines.length * 4.5 + 3;
  }

  // 5. DISCIPLINES SCHEDULE TABLE
  const col1W = maxTextW - 46;
  const col2W = 23;
  const col3W = 23;
  const col1X = marginX;
  const col2X = marginX + col1W;
  const col3X = col2X + col2W;

  pdf.setDrawColor(100, 100, 100);
  pdf.setLineWidth(0.25);
  pdf.rect(col1X, cursorY, col1W, 7);
  pdf.rect(col2X, cursorY, col2W, 7);
  pdf.rect(col3X, cursorY, col3W, 7);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(17, 17, 17);
  pdf.text('DISCIPLINA', col1X + 2, cursorY + 4.8);
  pdf.text('INÍCIO', col2X + col2W / 2, cursorY + 4.8, { align: 'center' });
  pdf.text('TÉRMINO', col3X + col3W / 2, cursorY + 4.8, { align: 'center' });
  cursorY += 7;

  docData.disciplinas.forEach((disc) => {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    const wrapped = pdf.splitTextToSize(disc.nome || 'Disciplina', col1W - 4);
    const rowH = Math.max(8, wrapped.length * 3.8 + 3);

    if (cursorY + rowH > pageHeight - 72) {
      pdf.addPage();
      cursorY = 20;
    }

    pdf.setDrawColor(100, 100, 100);
    pdf.rect(col1X, cursorY, col1W, rowH);
    pdf.rect(col2X, cursorY, col2W, rowH);
    pdf.rect(col3X, cursorY, col3W, rowH);

    pdf.setTextColor(17, 17, 17);
    pdf.text(wrapped, col1X + 2, cursorY + 4.2);
    pdf.setFontSize(8.5);
    pdf.text(disc.inicio || '-', col2X + col2W / 2, cursorY + rowH / 2 + 1.2, { align: 'center' });
    pdf.text(disc.termino || '-', col3X + col3W / 2, cursorY + rowH / 2 + 1.2, { align: 'center' });

    cursorY += rowH;
  });

  cursorY += 5;

  // 6. WORKLOAD & MEC RESOLUTION + LOCATION/DATE
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(24, 24, 27);
  const pMec = `O referido curso tem carga horária de ${docData.cargaHoraria}, com duração de ${docData.duracao} e reconhecido nos termos da ${docData.resolucaoMec}.`;
  const pMecLines = pdf.splitTextToSize(pMec, maxTextW);
  pdf.text(pMecLines, marginX, cursorY, { align: 'justify', maxWidth: maxTextW });
  cursorY += pMecLines.length * 4.4 + 6;

  pdf.text(`${docData.localEmissao}, ${formatLongDatePtBr(dateStr)}.`, pageWidth - marginX, cursorY, { align: 'right' });
  cursorY += 9;

  // 7. ICP-BRASIL SIGNATURE BOX
  const sigBoxW = 108;
  const sigBoxH = 22;
  const sigBoxX = (pageWidth - sigBoxW) / 2;
  const sigBoxY = Math.min(cursorY, pageHeight - 48);

  pdf.setFillColor(243, 244, 246);
  pdf.setDrawColor(180, 185, 190);
  pdf.rect(sigBoxX, sigBoxY, sigBoxW, sigBoxH, 'FD');

  pdf.setTextColor(17, 17, 17);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.5);
  pdf.text('Assinatura realizada por meio de certificado ICP-Brasil por:', sigBoxX + 3, sigBoxY + 5);
  pdf.setFont('helvetica', 'bold');
  pdf.text(docData.assinanteNome, sigBoxX + 3, sigBoxY + 9.5);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`CPF: ${docData.assinanteCpf}`, sigBoxX + 3, sigBoxY + 13.5);
  pdf.text('Consulta de veracidade https://validar.iti.gov.br/', sigBoxX + 3, sigBoxY + 18);

  if (logoPng) {
    const h = 6;
    const w = Math.min(22, h * logoRatio);
    pdf.addImage(logoPng, 'PNG', sigBoxX + sigBoxW - w - 3, sigBoxY + (sigBoxH - h) / 2, w, h);
  }

  // 8. FOOTER LOGO
  if (logoPng) {
    const h = 5;
    const w = Math.min(36, h * logoRatio);
    pdf.addImage(logoPng, 'PNG', (pageWidth - w) / 2, pageHeight - 13, w, h);
  } else {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(120, 120, 120);
    pdf.text(user.university || 'PORTAL DO ALUNO', pageWidth / 2, pageHeight - 9, { align: 'center' });
  }

  return pdf;
}
