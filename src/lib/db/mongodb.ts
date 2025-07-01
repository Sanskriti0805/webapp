import mongoose from 'mongoose'

const MONGODB_URI = "mongodb+srv://amit9798419925:7pc6BLQ8J7lyXFjq@cluster0.dl8o4va.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
console.log('MONGODB_URI', MONGODB_URI)

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env.local')
}

let isConnected = false

async function dbConnect() {
  if (isConnected) {
    return mongoose
  }

  try {
    // Use minimal connection options that are well-supported
    const options = {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }

    await mongoose.connect(MONGODB_URI, options)
    isConnected = true
    console.log('MongoDB connected successfully')
    return mongoose
  } catch (error) {
    console.error('MongoDB connection error:', error)
    
    // Try connection without any options as fallback
    try {
      console.log('Trying connection without options...')
      await mongoose.connect(MONGODB_URI)
      isConnected = true
      console.log('MongoDB connected successfully without options')
      return mongoose
    } catch (fallbackError) {
      console.error('Fallback MongoDB connection also failed:', fallbackError)
      throw fallbackError
    }
  }
}

export default dbConnect 