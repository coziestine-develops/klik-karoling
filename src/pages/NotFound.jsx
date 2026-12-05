import Button from '../components/Button';
import StatusView from '../components/StatusView';

export default function NotFound() {
  return (
    <StatusView
      icon="fa-compass"
      title="Hindi namin nahanap ang pahinang ito"
      body="Maaaring mali ang nai-type na address, o natanggal na ang pahina."
      action={<Button to="/">Bumalik sa Home</Button>}
    />
  );
}
