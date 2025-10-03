import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  await client.connect();
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { mail, password } = req.body || {};

    if (!mail || !password) {
      return res
        .status(400)
        .json({ success: false, message: 'Missing mail or password' });
    }

    const db = await connectToDatabase();
    const usersCollection = db.collection('Users');

    const existingUser = await usersCollection.findOne({ mail });

    if (existingUser) {
      return res
        .status(409)
        .json({
          success: false,
          message: 'User with this email already exists.',
        });
    }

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
