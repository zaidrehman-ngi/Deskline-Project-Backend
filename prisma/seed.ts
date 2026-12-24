import { config } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../src/generated/prisma/client';
import { TicketPriority, TicketStatus } from '../src/generated/prisma/enums';

config({ path: '.env.local', quiet: true });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

type SeedTicket = {
  title: string;
  description: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  requester: string;
  assignee?: string;
};

const categoryNames = [
  'Hardware',
  'Software',
  'Network',
  'Accounts & Access',
  'Printers',
];

const tickets: SeedTicket[] = [
  {
    title: 'Laptop battery drains in an hour',
    description:
      'My laptop battery goes from full to empty in about an hour, even with only the browser open.',
    category: 'Hardware',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    requester: 'usman',
    assignee: 'bilal',
  },
  {
    title: 'Second floor printer jams on every print',
    description:
      'The printer near the second floor kitchen jams on almost every page.',
    category: 'Printers',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    requester: 'ayesha',
    assignee: 'hina',
  },
  {
    title: 'Cannot connect to office Wi-Fi',
    description:
      'My laptop sees the office network but fails to connect since this morning.',
    category: 'Network',
    priority: 'HIGH',
    status: 'OPEN',
    requester: 'fahad',
  },
  {
    title: 'Need access to the finance shared drive',
    description:
      'I joined the finance team and need read and write access to the finance shared drive.',
    category: 'Accounts & Access',
    priority: 'MEDIUM',
    status: 'OPEN',
    requester: 'maria',
  },
  {
    title: 'Outlook keeps asking for password',
    description:
      'Outlook asks for my password every few minutes even after I enter it.',
    category: 'Software',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    requester: 'usman',
    assignee: 'hina',
  },
  {
    title: 'Monitor flickering on desk 14',
    description: 'The second monitor on desk 14 flickers every few seconds.',
    category: 'Hardware',
    priority: 'LOW',
    status: 'OPEN',
    requester: 'ayesha',
  },
  {
    title: 'VPN disconnects every few minutes',
    description:
      'When working from home the VPN drops every five to ten minutes.',
    category: 'Network',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    requester: 'maria',
    assignee: 'bilal',
  },
  {
    title: 'Request to install Visual Studio Code',
    description:
      'Please install Visual Studio Code on my laptop for a new project.',
    category: 'Software',
    priority: 'LOW',
    status: 'CLOSED',
    requester: 'fahad',
    assignee: 'bilal',
  },
  {
    title: 'Printer shows offline for the whole team',
    description:
      'Nobody on our team can print, the printer shows as offline on every laptop.',
    category: 'Printers',
    priority: 'HIGH',
    status: 'RESOLVED',
    requester: 'maria',
    assignee: 'hina',
  },
  {
    title: 'New joiner needs a laptop and email account',
    description:
      'A new developer joins on Monday and needs a laptop and an email account.',
    category: 'Accounts & Access',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    requester: 'usman',
    assignee: 'hina',
  },
  {
    title: 'Keyboard keys not working',
    description:
      'Some keys on my keyboard stopped working, including the space bar.',
    category: 'Hardware',
    priority: 'LOW',
    status: 'CLOSED',
    requester: 'maria',
    assignee: 'bilal',
  },
  {
    title: 'Slow internet in meeting room B',
    description:
      'Video calls in meeting room B keep freezing because the internet is very slow there.',
    category: 'Network',
    priority: 'MEDIUM',
    status: 'OPEN',
    requester: 'usman',
    assignee: 'bilal',
  },
  {
    title: 'Excel crashes when opening large files',
    description:
      'Excel closes without an error when I open the monthly report file.',
    category: 'Software',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    requester: 'ayesha',
    assignee: 'bilal',
  },
  {
    title: 'Locked out after password change',
    description:
      'I changed my password yesterday and now my account is locked.',
    category: 'Accounts & Access',
    priority: 'HIGH',
    status: 'RESOLVED',
    requester: 'fahad',
    assignee: 'hina',
  },
  {
    title: 'Scanner not sending emails',
    description:
      'The scan to email option on the printer does not send anything.',
    category: 'Printers',
    priority: 'LOW',
    status: 'OPEN',
    requester: 'fahad',
  },
  {
    title: 'Laptop overheating and fan is loud',
    description: 'My laptop gets very hot and the fan is loud even when idle.',
    category: 'Hardware',
    priority: 'MEDIUM',
    status: 'OPEN',
    requester: 'maria',
    assignee: 'hina',
  },
  {
    title: 'Teams calls drop audio',
    description:
      'In Teams calls the audio cuts out for a few seconds every few minutes.',
    category: 'Software',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    requester: 'ayesha',
    assignee: 'bilal',
  },
  {
    title: 'Ethernet port not working at desk 7',
    description: 'The network port at desk 7 does not give any connection.',
    category: 'Network',
    priority: 'LOW',
    status: 'CLOSED',
    requester: 'ayesha',
    assignee: 'hina',
  },
  {
    title: 'Need admin rights to install a printer driver',
    description:
      'I need to install the driver for the new label printer but I do not have admin rights.',
    category: 'Accounts & Access',
    priority: 'LOW',
    status: 'OPEN',
    requester: 'usman',
  },
  {
    title: 'Mouse double clicks on single click',
    description: 'My mouse registers a double click when I click once.',
    category: 'Hardware',
    priority: 'LOW',
    status: 'IN_PROGRESS',
    requester: 'fahad',
    assignee: 'hina',
  },
];

const comments = [
  {
    ticket: 0,
    author: 'bilal',
    body: 'Please bring the laptop to the IT desk, I will run a battery health check.',
  },
  { ticket: 0, author: 'usman', body: 'Dropped it off this morning.' },
  {
    ticket: 1,
    author: 'hina',
    body: 'I checked the printer. The rollers are worn out and I have ordered a replacement kit. Until then please use the first floor printer.',
  },
  { ticket: 1, author: 'ayesha', body: 'Thanks, I will use that one for now.' },
  {
    ticket: 2,
    author: 'fahad',
    body: 'Still not working, I am using my phone hotspot for now.',
  },
  {
    ticket: 4,
    author: 'hina',
    body: 'Your saved credentials were old. I cleared them and it should stop asking now.',
  },
  { ticket: 4, author: 'usman', body: 'Working now, thanks.' },
  {
    ticket: 6,
    author: 'bilal',
    body: 'Which network are you on when this happens?',
  },
  { ticket: 6, author: 'maria', body: 'Mostly my home Wi-Fi.' },
  {
    ticket: 8,
    author: 'hina',
    body: 'The print server was restarted and the printer is back online.',
  },
  {
    ticket: 9,
    author: 'hina',
    body: 'The laptop is ready. The email account will be created by tomorrow.',
  },
  {
    ticket: 12,
    author: 'bilal',
    body: 'Which version of Excel are you using?',
  },
  {
    ticket: 13,
    author: 'hina',
    body: 'Account unlocked. Please sign in with your new password.',
  },
  {
    ticket: 16,
    author: 'bilal',
    body: 'Updated Teams to the latest version and audio was fine in my test call.',
  },
];

async function main() {
  await prisma.comment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash('Password123!', 10);

  const userData = [
    {
      key: 'sara',
      name: 'Sara Khan',
      email: 'sara@deskline.test',
      role: 'ADMIN' as const,
    },
    {
      key: 'bilal',
      name: 'Bilal Ahmed',
      email: 'bilal@deskline.test',
      role: 'AGENT' as const,
    },
    {
      key: 'hina',
      name: 'Hina Raza',
      email: 'hina@deskline.test',
      role: 'AGENT' as const,
    },
    {
      key: 'usman',
      name: 'Usman Ali',
      email: 'usman@deskline.test',
      role: 'REQUESTER' as const,
    },
    {
      key: 'ayesha',
      name: 'Ayesha Malik',
      email: 'ayesha@deskline.test',
      role: 'REQUESTER' as const,
    },
    {
      key: 'fahad',
      name: 'Fahad Iqbal',
      email: 'fahad@deskline.test',
      role: 'REQUESTER' as const,
    },
    {
      key: 'maria',
      name: 'Maria Siddiqui',
      email: 'maria@deskline.test',
      role: 'REQUESTER' as const,
    },
  ];

  const users: Record<string, string> = {};
  for (const { key, ...data } of userData) {
    const user = await prisma.user.create({ data: { ...data, password } });
    users[key] = user.id;
  }

  const categories: Record<string, string> = {};
  for (const name of categoryNames) {
    const category = await prisma.category.create({ data: { name } });
    categories[name] = category.id;
  }

  const ticketIds: string[] = [];
  for (const t of tickets) {
    const ticket = await prisma.ticket.create({
      data: {
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: t.status,
        categoryId: categories[t.category],
        requesterId: users[t.requester],
        assigneeId: t.assignee ? users[t.assignee] : null,
      },
    });
    ticketIds.push(ticket.id);
  }

  for (const c of comments) {
    await prisma.comment.create({
      data: {
        body: c.body,
        ticketId: ticketIds[c.ticket],
        authorId: users[c.author],
      },
    });
  }

  console.log(
    `Seeded ${userData.length} users, ${categoryNames.length} categories, ${tickets.length} tickets, ${comments.length} comments`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
