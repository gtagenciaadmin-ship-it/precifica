import bcrypt from 'bcryptjs';

// In-memory user store (em produção, use banco de dados)
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export const users: User[] = [];

// Inicializar com admin padrão
async function initializeUsers() {
  if (users.length === 0) {
    const adminPasswordHash = await bcrypt.hash('gustavo25@', 12);
    users.push({
      id: '1',
      name: 'Gustavo Admin',
      email: 'gustavo',
      passwordHash: adminPasswordHash,
      role: 'admin',
      createdAt: new Date().toISOString(),
    });
  }
}

// Chamar inicialização
initializeUsers();

export function getUsers(): User[] {
  return users;
}

export function getUserByEmail(email: string): User | undefined {
  return users.find(u => u.email === email);
}

export function getUserById(id: string): User | undefined {
  return users.find(u => u.id === id);
}

export async function createUser(
  name: string,
  email: string,
  password: string,
  role: 'admin' | 'user' = 'user'
): Promise<User> {
  const existing = users.find(u => u.email === email);
  if (existing) {
    throw new Error('Email já cadastrado');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const newUser: User = {
    id: Date.now().toString(),
    name,
    email,
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  return newUser;
}

export async function updateUserPassword(email: string, newPassword: string): Promise<void> {
  const user = users.find(u => u.email === email);
  if (!user) throw new Error('Usuário não encontrado');
  user.passwordHash = await bcrypt.hash(newPassword, 12);
}

export function deleteUser(id: string): void {
  const index = users.findIndex(u => u.id === id);
  if (index !== -1) {
    users.splice(index, 1);
  }
}