import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  if (!client.isConnected?.()) {
    await client.connect();
  }
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  const { mail, password } = req.query;

  if (!mail || !password) {
    return res
      .status(400)
      .json({ success: false, message: 'Missing mail or password' });
  }

  try {
    const db = await connectToDatabase();
    const usersCollection = db.collection('Users');

    // Check if user already exists
    const existingUser = await usersCollection.findOne({ mail });
    if (existingUser) {
      return res
        .status(409)
        .json({
          success: false,
          message: 'User with this email already exists.',
        });
    }

    // Create new user
    const newUser = {
      mail,
      password,
      SelectedPeriod: '',
    };

    const result = await usersCollection.insertOne(newUser);

    if (result.insertedId) {
      return res
        .status(201)
        .json({ success: true, message: 'Registration successful' });
    } else {
      return res
        .status(500)
        .json({ success: false, message: 'Registration failed' });
    }
  } catch (error) {
    console.error('Error inserting user:', error);
    return res
      .status(500)
      .json({
        success: false,
        message: 'An error occurred during registration.',
      });
  }
}
