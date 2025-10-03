import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);
let cachedDb = null;

// Connect to MongoDB and cache connection
async function connectToDatabase() {
  if (cachedDb) return cachedDb;
  await client.connect();
  cachedDb = client.db('ExpanseTracker');
  return cachedDb;
}

export default async function handler(req, res) {
  // Handle preflight request
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { userId, oldPassword, newPassword } = req.body || {};

    // Validate required fields
    if (!userId || !oldPassword || !newPassword) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = await connectToDatabase();
    const usersCollection = db.collection('Users');

    // Find user by ID
    const user = await usersCollection.findOne({ _id: new ObjectId(userId) });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check old password
    if (user.password !== oldPassword) {
      return res.status(400).json({ error: 'Invalid old password' });
    }

    // Update password
    const updateResult = await usersCollection.updateOne(
      { _id: new ObjectId(userId) },
      { $set: { password: newPassword } }
    );

    if (updateResult.modifiedCount === 1) {
      return res.status(200).json({ message: 'Password updated successfully' });
    } else {
      return res.status(500).json({ error: 'Failed to update password' });
    }
  } catch (err) {
    console.error('Error in changePassword handler:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
