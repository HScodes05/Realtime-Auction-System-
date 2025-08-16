import { createClient } from '@supabase/supabase-js';
import { Sequelize } from 'sequelize';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

export const supabase = createClient(supabaseUrl, supabaseKey);

// Extract database connection details from Supabase URL
const dbUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

export const sequelize = new Sequelize(dbUrl || 'postgresql://user:pass@localhost:5432/auction_db', {
  dialect: 'postgres',
  logging: process.env.NODE_ENV === 'development' ? console.log : false,
  dialectOptions: {
    ssl: process.env.NODE_ENV === 'production' ? {
      require: true,
      rejectUnauthorized: false
    } : false
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});