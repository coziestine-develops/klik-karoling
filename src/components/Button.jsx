import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import styled, { css } from 'styled-components';

/*
 * Inspired by the Gumroad button: a flat block with a 1px border and a hard offset shadow.
 * On hover it lifts up and left, and the fill changes to the highlight color.
 * --bg is the resting fill, --hover-bg the fill on hover, --hover-text the label color on hover.
 */
const VARIANTS = {
  primary: { bg: '#C8102E', text: '#FFFFFF', hoverBg: '#F2B632', hoverText: '#0B2A20' },
  gold: { bg: '#F2B632', text: '#0B2A20', hoverBg: '#FFF7E8', hoverText: '#0B2A20' },
  secondary: { bg: '#103C2E', text: '#FFF7E8', hoverBg: '#F2B632', hoverText: '#0B2A20' },
  light: { bg: '#FFF7E8', text: '#103C2E', hoverBg: '#F2B632', hoverText: '#0B2A20' },
  ghost: { bg: '#E4ECE7', text: '#103C2E', hoverBg: '#F2B632', hoverText: '#0B2A20' },
};

const SIZES = {
  sm: { padding: '0.65em 1.4em', font: '0.9rem' },
  md: { padding: '0.8em 2em', font: '1rem' },
  lg: { padding: '1em 2.3em', font: '1.0625rem' },
};

const INK = '#0B2A20';

const buttonStyles = css`
  --bg: ${({ $bg }) => $bg};
  --hover-bg: ${({ $hoverBg }) => $hoverBg};
  --hover-text: ${({ $hoverText }) => $hoverText};
  --shadow: ${INK};

  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  max-width: 100%;
  width: ${({ $full }) => ($full ? '100%' : 'auto')};
  margin: 0;
  border: 2px solid var(--shadow);
  border-radius: 4px;
  padding: ${({ $size }) => SIZES[$size].padding};
  background: var(--bg);
  color: ${({ $text }) => $text};
  font-family: inherit;
  font-size: ${({ $size }) => SIZES[$size].font};
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease, color 0.2s ease;
  -webkit-tap-highlight-color: transparent;

  &:hover:not(:disabled) {
    color: var(--hover-text);
    background: var(--hover-bg);
    transform: translate(-0.25rem, -0.25rem);
    box-shadow: 0.25rem 0.25rem 0 var(--shadow);
  }

  &:active:not(:disabled) {
    transform: translate(0);
    box-shadow: none;
  }

  &:focus-visible {
    outline: 3px solid #f2b632;
    outline-offset: 3px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const StyledButton = styled.button`${buttonStyles}`;
const StyledLink = styled(Link)`${buttonStyles}`;
const StyledAnchor = styled.a`${buttonStyles}`;

/**
 * Button used across the app.
 * - `to` renders a router link, `href` renders an external link in a new tab.
 * Props prefixed with $ are styling-only and never reach the DOM.
 */
const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', to, href, fullWidth = false, type = 'button', children, ...rest },
  ref,
) {
  const colors = VARIANTS[variant] ?? VARIANTS.primary;
  const styling = {
    $bg: colors.bg,
    $text: colors.text,
    $hoverBg: colors.hoverBg,
    $hoverText: colors.hoverText,
    $size: size,
    $full: fullWidth,
  };

  if (to) return <StyledLink to={to} {...styling}>{children}</StyledLink>;
  if (href) {
    return (
      <StyledAnchor href={href} target="_blank" rel="noopener noreferrer" {...styling}>
        {children}
      </StyledAnchor>
    );
  }
  return (
    <StyledButton ref={ref} type={type} {...styling} {...rest}>
      {children}
    </StyledButton>
  );
});

export default Button;
