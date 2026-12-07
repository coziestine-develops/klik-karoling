import Button from '../components/Button';
import StatusView from '../components/StatusView';

export default function NotFound() {
  return (
    <StatusView
      icon="fa-compass"
      title="Hindi namin ma-find ang pahinang ito"
      body="Maaaring mali ang na-type na address, o na-delete na ang page."
      action={<Button to="/">Back to Home</Button>}
    />
  );
}
