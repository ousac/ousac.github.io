import type { Settings } from '@/lib/content/schema';

// Details used on the whole site.
const settings: Settings = {
  // The conference the homepage and menu show. Change it once this year's
  // conference is over and the next year's folder is ready.
  currentYear: 2027,

  siteUrl: 'https://www.ousac.ca',
  shortName: 'OUSAC',
  name: 'Ontario Universities Sports Analytics Coalition',
  // Shown in search results and link previews. Keep it under 160 characters:
  // sentences past that are left out. Update the number of clubs when it
  // changes.
  description:
    'OUSAC is a coalition of five Ontario university sports analytics clubs. It runs a yearly conference of student research and industry talks.',
  // Shown in the footer, after the full name.
  footerNote: 'Student-run since 2024.',

  email: 'info.ousac@gmail.com',
  // The subject already filled in when a visitor clicks an email link. Write
  // it as the visitor would, in a few words and with no year. The link on the
  // Code of conduct page has none on purpose: someone may be reporting harm.
  emailSubjects: {
    sponsor: 'Sponsoring OUSAC',
    // For a university that wants to join: on the homepage and Clubs page.
    clubs: 'Our university joining OUSAC',
    privacy: 'Privacy question',
    // The address at the bottom of every page.
    footer: 'Message from the OUSAC website',
  },
  // The sponsorship package on Google Drive. Set its sharing to "Anyone with
  // the link", or visitors cannot open it.
  sponsorPackageUrl:
    'https://drive.google.com/file/d/1CsZQhmkIYqIUHuJ_nr6anJXY_E_kW_rq/view?usp=sharing',

  socials: {
    instagram: 'https://www.instagram.com/ousacsportsanalytics/',
    linkedin:
      'https://www.linkedin.com/company/ontario-universities-sports-analytics-coalition/',
    x: 'https://x.com/_ousac',
    // Only search engines are told about this one. It is not in the footer.
    youtube: 'https://www.youtube.com/@OUSACConf',
  },
};

export default settings;
