declare module 'country-telephone-data' {
  interface CountryData {
    name: string;
    iso2: string;
    dialCode: string;
    format?: string;
    priority?: number;
    areaCodes?: string[] | null;
  }
  const allCountries: CountryData[];
  export { allCountries };
}
