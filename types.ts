

import type firebase from 'firebase/compat/app';


export const universityNames = [
  "Anhanguera", "Anhembi Morumbi", "Estacio", "FGV", "FIAP", "Fiesp", "FMU", "Impacta",
  "Mackenzie", "PUC-SP", "São Judas", "SENAC", "Uniasselvi", "Unicid", "Unicsul",
  "Unifesp", "UNINOVE", "UNIP", "USP"
] as const;

export type UniversityName = typeof universityNames[number];

export type UserStatus = 'pending' | 'approved';

export interface DocumentSubjectItem {
  nome: string;
  inicio: string;
  termino: string;
}

export interface UserDocumentData {
  rg?: string;
  cpf?: string;
  matricula?: string;
  semestreModulo?: string;
  anoSemestreLetivo?: string;
  periodoInicio?: string;
  periodoFim?: string;
  regime?: string;
  modalidade?: string;
  poloCidade?: string;
  cargaHoraria?: string;
  duracao?: string;
  cursoEntrada?: string;
  cursoConclusao?: string;
  resolucaoMec?: string;
  localEmissao?: string;
  assinanteNome?: string;
  assinanteCpf?: string;
  disciplinas?: DocumentSubjectItem[];
}

export interface User {
  uid: string; // Firebase Authentication User ID
  institutionalLogin: string;
  rgm: string;
  fullName: string;
  email: string; // User's real email for authentication
  university: UniversityName;
  course: string;
  campus: string;
  validity: string;
  birthDate?: string;
  gender?: 'masculino' | 'feminino' | 'outro';
  tempPassword?: string;
  lastAccess?: string;
  accessCount?: number;
  createdAt?: string;
  photo: string | null;
  status: UserStatus;
  isAdmin?: boolean;
  theme?: string; // e.g., 'default', 'unicsul', etc.
  themeSource?: 'auto' | 'user' | 'admin' | 'system';
  cardStyle?: 'old' | 'new';
  username?: string;
  documentData?: UserDocumentData;
}

export interface Comment {
  id: string;
  post_id: string;
  author_uid: string;
  content: string;
  created_at: string;
  author: Pick<User, 'fullName' | 'photo'>;
}

export interface Reaction {
  id: string;
  post_id: string;
  user_uid: string;
  emoji: string;
}

export interface Post {
  id: string;
  author_uid: string;
  content: string;
  image_url: string | null;
  created_at: string;
  author: Pick<User, 'fullName' | 'photo'>;
  comments: Comment[];
  reactions: Reaction[];
}

export type NotificationType = 'info' | 'warning' | 'urgent';

export interface Notification {
  id: string;
  message: string;
  type: NotificationType;
  createdAt: { seconds: number; nanoseconds: number; }; // Firestore Timestamp
  active: boolean;
  read?: boolean;
  dismissed?: boolean;
}