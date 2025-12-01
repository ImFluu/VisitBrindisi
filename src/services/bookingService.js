import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { firebaseAuthService } from './firebaseAuthService';

const bookingsCollection = collection(db, 'bookings');

export const bookingService = {
  async getBookings() {
    try {
      // Ottieni l'utente corrente
      const currentUser = firebaseAuthService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Utente non autenticato');
      }

      // Filtra le prenotazioni per userId
      const q = query(bookingsCollection, where('userId', '==', currentUser.uid));
      const querySnapshot = await getDocs(q);
      const bookings = [];
      querySnapshot.forEach((doc) => {
        bookings.push({ id: doc.id, ...doc.data() });
      });
      return bookings;
    } catch (error) {
      console.error('Firebase not available:', error.message);
      throw new Error('Impossibile caricare le prenotazioni. Verifica la connessione a Firebase.');
    }
  },

  async createBooking(bookingData) {
    try {
      // Ottieni l'utente corrente
      const currentUser = firebaseAuthService.getCurrentUser();
      if (!currentUser) {
        throw new Error('Utente non autenticato');
      }

      const docRef = await addDoc(bookingsCollection, {
        ...bookingData,
        userId: currentUser.uid, // Aggiungi userId per filtrare le prenotazioni
        status: 'confirmed',
        locationId: bookingData.locationId || bookingData.serviceId, // Aggiunto locationId per compatibilità
      });
      return { id: docRef.id, ...bookingData, userId: currentUser.uid, status: 'confirmed', locationId: bookingData.locationId || bookingData.serviceId };
    } catch (error) {
      console.error('Firebase not available:', error.message);
      throw new Error('Impossibile creare la prenotazione. Verifica la connessione a Firebase.');
    }
  },

  async updateBookingStatus(bookingId, status) {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: status,
      });
      return { success: true, message: 'Stato prenotazione aggiornato' };
    } catch (error) {
      console.error('Firebase not available:', error.message);
      throw new Error('Impossibile aggiornare la prenotazione. Verifica la connessione a Firebase.');
    }
  },

  async cancelBooking(bookingId) {
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
      return { success: true, message: 'Prenotazione cancellata' };
    } catch (error) {
      console.error('Firebase not available:', error.message);
      throw new Error('Impossibile cancellare la prenotazione. Verifica la connessione a Firebase.');
    }
  },
};
