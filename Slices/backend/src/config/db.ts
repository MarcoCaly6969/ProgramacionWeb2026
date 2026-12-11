import mongoose from 'mongoose';

export const connectDB = async (uri: string): Promise<void> => {
  try {
    await mongoose.connect(uri, {
      dbName: 'slices_app',
    });
    console.log('Conectado a MongoDB Atlas (base de datos: slices_app)');
  } catch (error) {
    console.error('Error conectando a MongoDB Atlas:', error);
    process.exit(1);
  }
};