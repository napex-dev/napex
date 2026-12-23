// Auth.JWT and Auth.JWS: construction, the getters and setters, and what a test without a certificate gets from the compact serialization.
List<String> out = new List<String>();
Auth.JWT jwt = new Auth.JWT();
out.add('new: iss ' + jwt.getIss() + ' sub ' + jwt.getSub() + ' aud ' + jwt.getAud() + ' validity ' + jwt.getValidityLength() + ' claims ' + jwt.getAdditionalClaims());
jwt.setIss('issuer');
jwt.setSub('subject');
jwt.setAud('audience');
jwt.setValidityLength(120);
jwt.setAdditionalClaims(new Map<String, Object>{ 'a' => 1, 'b' => 'two' });
out.add('set: iss ' + jwt.getIss() + ' sub ' + jwt.getSub() + ' aud ' + jwt.getAud() + ' validity ' + jwt.getValidityLength() + ' claims ' + jwt.getAdditionalClaims());
try { jwt.setValidityLength(-1); out.add('negative length ' + jwt.getValidityLength()); } catch (Exception e) { out.add('negative length ' + e.getTypeName() + ' ' + e.getMessage()); }
// The payload holds the time of the call and a random jti, so only its shape is asked.
Map<String, Object> payload = (Map<String, Object>) JSON.deserializeUntyped(jwt.toJSONString());
List<String> keys = new List<String>(payload.keySet());
keys.sort();
out.add('payload keys ' + keys + ' iss ' + payload.get('iss') + ' sub ' + payload.get('sub') + ' aud ' + payload.get('aud') + ' a ' + payload.get('a') + ' b ' + payload.get('b'));
Long iat = Long.valueOf(String.valueOf(payload.get('iat')));
Long exp = Long.valueOf(String.valueOf(payload.get('exp')));
Long nbf = Long.valueOf(String.valueOf(payload.get('nbf')));
out.add('exp - iat ' + (exp - iat) + ' iat - nbf ' + (iat - nbf) + ' jti length ' + String.valueOf(payload.get('jti')).length());
out.add('payload of a new JWT ' + new Auth.JWT().toJSONString().replaceAll('[0-9]{10}', '<time>').replaceAll('"jti":"[^"]*"', '"jti":"<id>"'));
Auth.JWS jws = new Auth.JWS(jwt, 'certName');
out.add('jws constructed ' + (jws != null));
try { out.add('compact ' + jws.getCompactSerialization()); } catch (Exception e) { out.add('compact ' + e.getTypeName() + ' ' + e.getMessage().left(60)); }
try { out.add('compact of a null JWT ' + new Auth.JWS((Auth.JWT) null, 'certName').getCompactSerialization()); } catch (Exception e) { out.add('compact null jwt ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('compact of a null cert ' + new Auth.JWS(jwt, (String) null).getCompactSerialization()); } catch (Exception e) { out.add('compact null cert ' + e.getTypeName() + ' ' + e.getMessage()); }
try {
    Auth.JWTBearerTokenExchange ex = new Auth.JWTBearerTokenExchange('https://example.com/token', jws);
    out.add('exchange constructed ' + (ex != null) + ' grant ' + ex.getGrantType());
    try { out.add('token ' + ex.getAccessToken()); } catch (Exception e) { out.add('token ' + e.getTypeName() + ' ' + e.getMessage().left(60)); }
} catch (Exception e) { out.add('exchange ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
