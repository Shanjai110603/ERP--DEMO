import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    let dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
    if (!fs.existsSync(dbPath)) {
      dbPath = path.join(process.cwd(), 'dev.db');
    }

    if (!fs.existsSync(dbPath)) {
      return new NextResponse('Database file not found', { status: 404 });
    }

    const fileBuffer = fs.readFileSync(dbPath);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/x-sqlite3',
        'Content-Disposition': `attachment; filename="erp_demo_backup_${new Date().toISOString().split('T')[0]}.db"`,
      },
    });
  } catch (error) {
    return new NextResponse('Backup download failed', { status: 500 });
  }
}

