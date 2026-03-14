import Board from "../components/Board";
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent
} from '@ionic/react';


const Home: React.FC = () => {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Task Board</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <Board />
      </IonContent>
    </IonPage>
  );
};

export default Home;