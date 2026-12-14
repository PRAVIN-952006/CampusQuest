import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from './App';
import RetroButton from './components/RetroButton';
import RetroCard from './components/RetroCard';

describe('App shell, 5-tab routing, and NES.css retro theme', () => {
  it('renders the application heading and hides Admin tab for student role', () => {
    const html = renderToStaticMarkup(<App initialPath="/explore" initialRole="student" />);
    expect(html).toContain('CampusQuest: Jhalwa Edition');
    expect(html).toContain('Explore Jhalwa');
    expect(html).toContain('/map');
    expect(html).toContain('/eats');
    expect(html).toContain('/profile');
    expect(html).not.toContain('href="/admin"');
  });

  it('shows Admin tab and renders Moderator Console when role is moderator', () => {
    const html = renderToStaticMarkup(<App initialPath="/admin" initialRole="moderator" />);
    expect(html).toContain('href="/admin"');
    expect(html).toContain('Moderator Console');
  });

  it('redirects non-moderator /admin route safely to Explore', () => {
    const html = renderToStaticMarkup(<App initialPath="/admin" initialRole="student" />);
    expect(html).toContain('Explore Jhalwa');
    expect(html).not.toContain('Moderator Console');
  });

  it('renders Map, Eats, and Profile routes cleanly', () => {
    expect(renderToStaticMarkup(<App initialPath="/map" />)).toContain('Interactive Campus Map');
    expect(renderToStaticMarkup(<App initialPath="/eats" />)).toContain('Campus &amp; Jhalwa Eats');
    expect(renderToStaticMarkup(<App initialPath="/profile" />)).toContain('Explorer Profile');
  });

  it('supports day and night theme palettes via data-theme attribute', () => {
    const dayHtml = renderToStaticMarkup(<App initialPath="/explore" initialTheme="day" />);
    const nightHtml = renderToStaticMarkup(<App initialPath="/explore" initialTheme="night" />);
    expect(dayHtml).toContain('data-theme="day"');
    expect(nightHtml).toContain('data-theme="night"');
  });

  it('renders RetroCard and RetroButton with NES.css classes and variants', () => {
    const cardHtml = renderToStaticMarkup(
      <RetroCard title="TEST CARD" variant="gold" rounded>
        Body copy
      </RetroCard>,
    );
    expect(cardHtml).toContain('nes-container');
    expect(cardHtml).toContain('with-title');
    expect(cardHtml).toContain('is-rounded');
    expect(cardHtml).toContain('TEST CARD');

    const btnHtml = renderToStaticMarkup(
      <RetroButton variant="primary" size="sm">
        Start Quest
      </RetroButton>,
    );
    expect(btnHtml).toContain('nes-btn');
    expect(btnHtml).toContain('is-primary');
    expect(btnHtml).toContain('Start Quest');
  });
});
