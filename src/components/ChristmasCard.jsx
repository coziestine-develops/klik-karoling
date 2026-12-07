import styled from 'styled-components';
import { OutlineGift, Snowfall } from './Decorations';

/** Flip card. The front shows the gift, and hovering rolls up a red greeting panel. */
const ChristmasCard = () => {
  return (
    <StyledWrapper>
      <div className="card">
        <Snowfall count={18} />

        <div className="card__front">
          <div className="card__visual">
            <OutlineGift className="card__gift" />
          </div>
          <p className="card__title">I-tap to Reveal</p>
        </div>

        <div className="card__content">
          <p className="card__heading">Klik-Karoling-Pamaskong Hatid ng Puso</p>
          <p className="card__description">
            Ipadama ang inyong mga pagbati ngayong Pasko! Kahit malayo ang inyong mga mahal sa buhay, maihahatid ng inyong mga awitin ang saya at pagmamahal sa bawat tahanan.          </p>
        </div>
      </div>
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div`
  width: 100%;
  max-width: 22rem;

  .card {
    position: relative;
    width: 100%;
    max-width: 22rem;
    height: 19rem;
    background-color: #103c2e;
    border: 2px solid #0b2a20;
    border-radius: 1.5rem;
    overflow: hidden;
    perspective: 1000px;
    box-shadow: 6px 6px 0 #0b2a20;
    transition: transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  .card:hover {
    transform: scale(1.04);
    box-shadow: 8px 8px 0 #0b2a20;
  }

  .card__front {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: 1.5rem;
    box-sizing: border-box;
  }

  .card__visual {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 9.5rem;
  }

  .card__gift {
    width: 10rem;
    height: 10rem;
  }

  .card__title {
    margin: 0;
    font-family: 'Syne', system-ui, sans-serif;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #fff7e8;
  }

  .card__content {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 1.75rem;
    box-sizing: border-box;
    background-color: #f2b632;
    color: #fff7e8;
    transform: rotateX(-90deg);
    transform-origin: bottom;
    transition: transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }

  .card:hover .card__content {
    transform: rotateX(0deg);
  }

  .card__heading {
    margin: 0;
    font-family: 'Syne', system-ui, sans-serif;
    font-size: 1.2rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #0b2a20;
  }

  .card__description {
    margin: 0.75rem 0 0;
    font-size: 0.95rem;
    line-height: 1.5;
    color: #0b2a20;
  }
`;

export default ChristmasCard;