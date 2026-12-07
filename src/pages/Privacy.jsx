import LegalPage from './LegalPage';

export default function Privacy() {
  return (
    <LegalPage title="Private Privacy" titleSize="text-3xl sm:text-4xl" textSize="text-base">
      <h2>Anong Impormasyon ang Kinokolekta Namin</h2>
      <p>
        Kapag gumawa kayo ng Karoling page, kinokolekta at iniimbak namin ang pangalan ng inyong grupo, greeting message, video ng inyong caroling, at GCash QR code na inyong ina-upload. Hindi namin hinihingi ang inyong account, email address, o password.
      </p>

      <h2>Paano Namin Ginagamit ang Impormasyon ninyo</h2>
      <p>
        Ginagamit namin ang impormasyong inyong ibinigay para maipakita ang inyong Karoling page sa mga taong may access sa link nito, at para mapanatiling maayos at secure ang aming service. Hindi namin ibinebenta o ipinagpapalit ang inyong information.
      </p>

      <h2>Proteksyon Laban sa Abuse</h2>
      <p>
        Para maiwasan ang abuse ng aming service, nililimitahan namin ang bilang ng requests na pwedeng gawin sa loob ng isang oras, at gumagamit kami ng hashed identifiers. Sa ganitong paraan, hindi namin iniimbak ang buong IP address ng mga bumibisita sa website.
      </p>

      <h2>Gaano Katagal Namin Itinatabi ang Inyong Files</h2>
      <p>
        Awtomatikong mawawalan ng bisa ang bawat Karoling page pagkalipas ng 180 araw, at kasabay nito ay mabubura rin ang mga kaugnay na files. Ang mga upload na hindi natapos ay awtomatikong mabubura pagkalipas ng 24 na oras.
      </p>

      <h2>Mga Pamasko at GCash</h2>
      <p>
        Opsyonal lang ang pagbibigay ng pamasko. Kung nais ng manonood na magbigay, direkta itong mapupunta sa GCash account ng gumawa ng page. Hindi kami tumatanggap, humahawak, nagpoproseso, o nagbeberipika ng anumang payment o transaction.
      </p>
    </LegalPage>
  );
}
