import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('backupFile') as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No backup file provided in request.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Basic SQLite header check: First 16 bytes must start with "SQLite format 3\0"
    const header = buffer.subarray(0, 16).toString();
    if (!header.startsWith('SQLite format 3')) {
      return NextResponse.json({
        success: false,
        error: 'Invalid database backup format. Must be a valid SQLite3 database file.',
      }, { status: 400 });
    }

    let targetDbPath = path.join(process.cwd(), 'prisma', 'dev.db');
    if (!fs.existsSync(path.dirname(targetDbPath))) {
      fs.mkdirSync(path.dirname(targetDbPath), { recursive: true });
    }

    // Safety backup of existing db
    if (fs.existsSync(targetDbPath)) {
      const backupPath = `${targetDbPath}.safety_${Date.now()}.bak`;
      fs.copyFileSync(targetDbPath, backupPath);
    }

    // Overwrite database
    fs.writeFileSync(targetDbPath, buffer);

    return NextResponse.json({
      success: true,
      message: 'Database backup restored successfully. Please refresh the application.',
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Database restore failed.' }, { status: 500 });
  }
}
