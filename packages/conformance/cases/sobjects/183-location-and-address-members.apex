// The members of Location and Address the docs list: getDistance on an instance, to an Address too, and each getter as a property.
Savepoint sbSp = Database.setSavepoint();
List<String> out = new List<String>();
Location a = Location.newInstance(10.5, 20.5);
Location b = Location.newInstance(3.25, 4.75);
out.add('mi ' + a.getDistance(b, 'mi') + ' same as static ' + (a.getDistance(b, 'mi') == Location.getDistance(a, b, 'mi')));
out.add('km ' + a.getDistance(b, 'km'));
out.add('unit case ' + a.getDistance(b, 'KM'));
out.add('self ' + a.getDistance(a, 'km'));
Double lat = a.latitude;
Double lng = a.longitude;
out.add('properties ' + lat + ' ' + lng + ' ' + a.Latitude + ' ' + a?.longitude);
Location none;
out.add('safe ' + none?.latitude);
try { out.add('null ' + none.latitude); } catch (Exception e) { out.add('null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('to null ' + a.getDistance(null, 'mi')); } catch (Exception e) { out.add('to null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('null unit ' + a.getDistance(b, null)); } catch (Exception e) { out.add('null unit ' + e.getTypeName() + ' ' + e.getMessage()); }
Account acc = new Account(Name = 'Members', BillingStreet = '1 Main St', BillingCity = 'Springfield', BillingState = 'IL', BillingPostalCode = '62701', BillingCountry = 'United States', BillingLatitude = 39.78, BillingLongitude = -89.65);
Account noPoint = new Account(Name = 'Members no point', BillingCity = 'Aarhus');
insert new List<Account>{ acc, noPoint };
Address x = [SELECT BillingAddress FROM Account WHERE Id = :acc.Id].BillingAddress;
out.add('address ' + x.street + ' | ' + x.city + ' | ' + x.state + ' | ' + x.stateCode + ' | ' + x.postalCode + ' | ' + x.country + ' | ' + x.countryCode + ' | ' + x.latitude + ' | ' + x.longitude + ' | ' + x.geocodeAccuracy);
String city = x.City;
out.add('city ' + city);
out.add('from address ' + x.getDistance(a, 'mi'));
out.add('to address ' + a.getDistance(x, 'mi'));
out.add('static address ' + Location.getDistance(x, a, 'mi'));
Address y = [SELECT BillingAddress FROM Account WHERE Id = :noPoint.Id].BillingAddress;
out.add('no point ' + y.latitude);
try { out.add('no point distance ' + y.getDistance(a, 'mi')); } catch (Exception e) { out.add('no point distance ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
Database.rollback(sbSp);
