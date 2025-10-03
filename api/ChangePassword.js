import { MongoClient, ObjectId } from 'mongodb';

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
  const { userid, oldpassword, newpassword } = req.query;

  if (!userid || !oldpassword || !newpassword) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  try {
    const db = await connectToDatabase();
    const usersCollection = db.collection('Users');

    // Check if old password matches
    const user = await usersCollection.findOne({ _id: new ObjectId(userid) });

    if (!user || user.password !== oldpassword) {
      return res.status(400).json({ error: 'Invalid old password' });
    }

    // Update user's password
    await usersCollection.updateOne(
      { _id: new ObjectId(userid) },
      { $set: { password: newpassword } }
    );

    return res.status(200).json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
