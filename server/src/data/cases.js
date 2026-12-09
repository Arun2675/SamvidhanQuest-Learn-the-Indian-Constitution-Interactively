// Landmark cases offered by the Case Explainer. Only ids in this list are sent to Claude.
export const CASES = [
  { id: 'shankari-prasad', name: 'Shankari Prasad v. Union of India', year: 1951 },
  { id: 'golaknath', name: 'I.C. Golaknath v. State of Punjab', year: 1967 },
  { id: 'kesavananda', name: 'Kesavananda Bharati v. State of Kerala', year: 1973 },
  { id: 'indira-raj-narain', name: 'Indira Nehru Gandhi v. Raj Narain', year: 1975 },
  { id: 'adm-jabalpur', name: 'ADM Jabalpur v. Shivkant Shukla', year: 1976 },
  { id: 'maneka', name: 'Maneka Gandhi v. Union of India', year: 1978 },
  { id: 'minerva', name: 'Minerva Mills v. Union of India', year: 1980 },
  { id: 'olga-tellis', name: 'Olga Tellis v. Bombay Municipal Corporation', year: 1985 },
  { id: 'shah-bano', name: 'Mohd. Ahmed Khan v. Shah Bano Begum', year: 1985 },
  { id: 'indra-sawhney', name: 'Indra Sawhney v. Union of India', year: 1992 },
  { id: 'sr-bommai', name: 'S.R. Bommai v. Union of India', year: 1994 },
  { id: 'vishaka', name: 'Vishaka v. State of Rajasthan', year: 1997 },
  { id: 'puttaswamy', name: 'Justice K.S. Puttaswamy (Retd.) v. Union of India', year: 2017 },
  { id: 'navtej-johar', name: 'Navtej Singh Johar v. Union of India', year: 2018 },
];

export const findCase = (id) => CASES.find((c) => c.id === id);
