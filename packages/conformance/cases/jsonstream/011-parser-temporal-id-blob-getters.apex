JSONParser p = JSON.createParser('{"ds":"2024-03-09","dts":"2024-03-09T14:05:07.000Z","dts2":"2024-03-09T14:05:07+02:00","dts3":"2024-03-09T14:05:07.123Z","tms":"14:05:07.008Z","tms2":"00:00:00.000Z","id":"001000000000001AAA","id15":"001000000000001","b64":"aGVsbG8=","e64":"","bad":"nope","nul":null}');
p.nextToken();
while (p.nextToken() != null) {
  if (p.getCurrentToken() != JSONToken.FIELD_NAME) continue;
  String name = p.getCurrentName();
  p.nextToken();
  String out = name + ' ' + p.getCurrentToken();
  if (name.startsWith('ds')) { try { out += ' date=' + p.getDateValue(); } catch (Exception e) { out += ' date!' + e.getTypeName(); } }
  if (name.startsWith('dts')) { try { out += ' dt=' + p.getDateTimeValue(); } catch (Exception e) { out += ' dt!' + e.getTypeName(); } }
  if (name.startsWith('tms')) { try { out += ' time=' + p.getTimeValue(); } catch (Exception e) { out += ' time!' + e.getTypeName(); } }
  if (name.startsWith('id') || name == 'bad') { try { out += ' id=' + p.getIdValue(); } catch (Exception e) { out += ' id!' + e.getTypeName() + ':' + e.getMessage(); } }
  if (name.endsWith('64')) { try { out += ' blob=[' + p.getBlobValue().toString() + ']'; } catch (Exception e) { out += ' blob!' + e.getTypeName(); } }
  System.debug(out);
}
