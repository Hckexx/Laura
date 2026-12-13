import { CONTACT_EMAIL, LEGAL_UPDATED } from './about'

export interface LegalDoc {
  slug: 'copyright' | 'terms' | 'privacy'
  title: string
  summary: string
  sections: { h: string; p: string[] }[]
}

export { LEGAL_UPDATED }

export const legalDocs: LegalDoc[] = [
  {
    slug: 'copyright',
    title: 'Copyright and DMCA',
    summary: 'What LauraTV does and does not host, who owns the artwork, and how rights holders can reach us.',
    sections: [
      { h: 'LauraTV does not host video', p: [
        'LauraTV is a catalogue and viewing interface. It does not upload, store or serve any video or audio files. When you press play, your browser loads a player from a third-party server that LauraTV does not own, operate or control.',
      ] },
      { h: 'Artwork and information', p: [
        'Movie and series information, posters and backdrops come from The Movie Database (TMDB). Anime information comes from MyAnimeList through the Jikan API, with AniList as a backup. All titles, images and trademarks belong to their respective owners and are shown to describe the titles they relate to.',
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      ] },
      { h: 'What belongs to LauraTV', p: [
        'The LauraTV name, logo, design and original source code are © 2026 Muhammed Usmaan Ibrahim T. You may not copy or redistribute them without permission.',
      ] },
      { h: 'Notice for rights holders', p: [
        'If you own a work and believe it is being linked to or played through LauraTV without permission, send a notice to ' + CONTACT_EMAIL + ' that includes:',
        '1. A description of the work you own.  2. The LauraTV page address where it appears.  3. Your name, address, email and phone number.  4. A statement that you believe in good faith the use is not authorised by you, your agent or the law.  5. A statement that the information in your notice is accurate and that you are the owner or authorised to act for the owner.  6. Your physical or electronic signature.',
        'We review notices promptly and will remove the listing or link where appropriate. Because the video itself is hosted by third parties, we also recommend sending your notice to the server that hosts it.',
      ] },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms of use',
    summary: 'The simple rules for using LauraTV.',
    sections: [
      { h: 'Using LauraTV', p: [
        'LauraTV is provided free, for personal and non-commercial use. By using it you agree to these terms. If you do not agree, please do not use the site or the app.',
      ] },
      { h: 'Third-party content', p: [
        'Playback comes from third-party servers. They can be slow, change without notice, show their own ads or stop working. LauraTV does not control them and is not responsible for what they show or collect.',
        'You are responsible for making sure that watching a title is lawful where you live.',
      ] },
      { h: 'What you must not do', p: [
        'Do not abuse the service, overload it with automated requests, try to break it, or use it to harass others in watch rooms. Rooms are public to anyone with the code, so keep personal information out of the chat.',
      ] },
      { h: 'No warranty', p: [
        'LauraTV is provided as it is, without promises that it will always be available, accurate or error-free. To the fullest extent the law allows, we are not liable for any loss arising from using it.',
      ] },
      { h: 'Changes and contact', p: [
        'We may change the service or these terms at any time. Questions go to ' + CONTACT_EMAIL + '.',
      ] },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy',
    summary: 'What is stored on your device, what is sent to us, and what third parties may see.',
    sections: [
      { h: 'No account', p: [
        'LauraTV has no sign-up. Your watch history, My List, Watch later, profile name and colour, server choices and shield settings are saved in your browser on your device only. Clear them any time from your Profile page or by clearing site data.',
      ] },
      { h: 'What we receive', p: [
        'To count active visitors, LauraTV sends a random device identifier (generated in your browser), the platform ("web") and the app version to our database. It contains no name, email or location.',
        'Requests for titles go to the LauraTV media API, which fetches from TMDB and Jikan. Like any server, it sees your IP address in its logs.',
      ] },
      { h: 'Watch rooms', p: [
        'In a room, your display name, colour and messages are sent in real time to other people in the same room through our watch-together server. Chat messages are kept in memory only and are deleted when the room closes. Anyone with the code can join, so do not share private details.',
      ] },
      { h: 'Third-party players', p: [
        'Video players run inside frames loaded from other companies. They may set cookies, measure viewing or show ads under their own policies, which we do not control. The Shield setting reduces pop-ups and redirects but cannot stop every kind of tracking.',
      ] },
      { h: 'Contact', p: [
        'For privacy questions or to ask about data tied to your device identifier, email ' + CONTACT_EMAIL + '.',
      ] },
    ],
  },
]
