import LegalPage from './LegalPage';

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" titleSize="text-3xl sm:text-4xl" textSize="text-base">
      <h2>What Information We Collect</h2>
      <p>
        Kapag gumawa kayo ng Karoling page, kinokolekta at iniimbak namin ang pangalan ng inyong grupo, mensahe o pamaskong pagbati, video ng inyong caroling, at GCash QR code na inyong ina-upload. Hindi namin hinihingi ang inyong account, email address, o password.
      </p>

      <h2>How We Use Your Information</h2>
      <p>
        Ginagamit namin ang impormasyong inyong ibinigay upang maipakita ang inyong Karoling page sa mga taong may access sa link nito, at upang mapanatiling maayos at ligtas ang aming serbisyo. Hindi namin ibinebenta o ipinagpapalit ang inyong impormasyon.
      </p>

      <h2>Protection Against Abuse</h2>
      <p>
        Upang maiwasan ang maling paggamit ng aming serbisyo, nililimitahan namin ang bilang ng mga kahilingang maaaring gawin sa loob ng isang oras at gumagamit kami ng mga hashed identifier. Sa ganitong paraan, hindi namin iniimbak ang buong IP address ng mga bumibisita sa website.
      </p>

      <h2>How Long We Keep Your Files</h2>
      <p>
        Awtomatikong mawawalan ng bisa ang bawat Karoling page pagkalipas ng 180 araw. Kasabay nito, buburahin din ang mga kaugnay na file nito. Ang mga upload na hindi natapos ay awtomatikong binubura pagkalipas ng 24 na oras.
      </p>

      <h2>Christmas Donations and GCash</h2>
      <p>
        Opsyonal lamang ang pagbibigay ng pamasko. Kung nais ng manonood na magbigay, direkta itong mapupunta sa GCash account ng gumawa ng page. Hindi kami tumatanggap, humahawak, nagpoproseso, o nagbeberipika ng anumang bayad o transaksyon.
      </p>
    </LegalPage>
  );
}