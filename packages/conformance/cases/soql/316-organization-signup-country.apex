// The country the org signed up in, on the Organization row.
Organization o = [SELECT SignupCountryIsoCode FROM Organization];
System.debug(o.SignupCountryIsoCode);
