import { NextResponse } from 'next/server'
import dbConnect from '@/lib/db/mongodb'

export async function GET() {
  try {
    console.log('Testing MongoDB connection...')
    
    // Test the connection
    const mongoose = await dbConnect()
    console.log('MongoDB connected successfully')
    
    // Test if we can access the database
    const db = mongoose.connection.db
    if (!db) {
      throw new Error('Database connection not established')
    }
    
    const collections = await db.listCollections().toArray()
    
    return NextResponse.json({
      success: true,
      message: 'MongoDB connection successful',
      collections: collections.map(col => col.name),
      database: db.databaseName
    })
  } catch (error) {
    console.error('MongoDB connection error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'MongoDB connection failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 