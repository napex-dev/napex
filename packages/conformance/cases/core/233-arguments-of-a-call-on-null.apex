// Whether the arguments of a method called on null run, which error wins when one throws, and that ?. skips them.
SObject noRecord; Account noAccount; String noText; List<String> noList; Set<String> noSet; Map<String, String> noMap; List<SObject> noRecords;
Core_NullCall noItem; Comparable noInterface; Object noObject; Integer noInteger; Long noLong; Decimal noDecimal; Double noDouble; Boolean noBoolean;
Id noId; Date noDate; Datetime noDatetime; Time noTime; Exception noException; HttpRequest noRequest; Pattern noPattern; Type noType;
Schema.SObjectType noSObjectType; JSONGenerator noGenerator; LoggingLevel noEnum;
Contact lonely = new Contact(); List<String> holdsNull = new List<String>{ null }; Core_NullCall item = new Core_NullCall();
for (Boolean failing : new List<Boolean>{ false, true }) {
    Core_NullCall.failing = failing;
    try { noRecord.getSObject(Core_NullCall.text('a')); Core_NullCall.show('record getSObject', null); } catch (Exception e) { Core_NullCall.show('record getSObject', e); }
    try { noRecord.get(Core_NullCall.text('a')); Core_NullCall.show('record get', null); } catch (Exception e) { Core_NullCall.show('record get', e); }
    try { noRecord.put(Core_NullCall.text('a'), Core_NullCall.any(1)); Core_NullCall.show('record put', null); } catch (Exception e) { Core_NullCall.show('record put', e); }
    try { noRecord.addError(Core_NullCall.text('a')); Core_NullCall.show('record addError', null); } catch (Exception e) { Core_NullCall.show('record addError', e); }
    try { noAccount.getSObjects(Core_NullCall.text('a')); Core_NullCall.show('account getSObjects', null); } catch (Exception e) { Core_NullCall.show('account getSObjects', e); }
    try { noAccount.Name.addError(Core_NullCall.text('a')); Core_NullCall.show('account field addError', null); } catch (Exception e) { Core_NullCall.show('account field addError', e); }
    try { noAccount.Name.contains(Core_NullCall.text('a')); Core_NullCall.show('account field contains', null); } catch (Exception e) { Core_NullCall.show('account field contains', e); }
    try { noText.contains(Core_NullCall.text('a')); Core_NullCall.show('text contains', null); } catch (Exception e) { Core_NullCall.show('text contains', e); }
    try { noText.replace(Core_NullCall.text('a'), Core_NullCall.text('b')); Core_NullCall.show('text replace', null); } catch (Exception e) { Core_NullCall.show('text replace', e); }
    try { noText.substring(Core_NullCall.whole(1)); Core_NullCall.show('text substring', null); } catch (Exception e) { Core_NullCall.show('text substring', e); }
    try { noText.equals(Core_NullCall.text('a')); Core_NullCall.show('text equals', null); } catch (Exception e) { Core_NullCall.show('text equals', e); }
    try { noText.split(Core_NullCall.text('a'), Core_NullCall.whole(1)); Core_NullCall.show('text split', null); } catch (Exception e) { Core_NullCall.show('text split', e); }
    try { noList.add(Core_NullCall.text('a')); Core_NullCall.show('list add', null); } catch (Exception e) { Core_NullCall.show('list add', e); }
    try { noList.add(Core_NullCall.whole(1), Core_NullCall.text('a')); Core_NullCall.show('list add at', null); } catch (Exception e) { Core_NullCall.show('list add at', e); }
    try { noList.get(Core_NullCall.whole(1)); Core_NullCall.show('list get', null); } catch (Exception e) { Core_NullCall.show('list get', e); }
    try { noList.remove(Core_NullCall.whole(1)); Core_NullCall.show('list remove', null); } catch (Exception e) { Core_NullCall.show('list remove', e); }
    try { noList.addAll(Core_NullCall.texts(new List<String>())); Core_NullCall.show('list addAll', null); } catch (Exception e) { Core_NullCall.show('list addAll', e); }
    try { noList.equals(Core_NullCall.any(1)); Core_NullCall.show('list equals', null); } catch (Exception e) { Core_NullCall.show('list equals', e); }
    try { noRecords.add(Core_NullCall.record(new Account())); Core_NullCall.show('records add', null); } catch (Exception e) { Core_NullCall.show('records add', e); }
    try { noSet.add(Core_NullCall.text('a')); Core_NullCall.show('set add', null); } catch (Exception e) { Core_NullCall.show('set add', e); }
    try { noSet.contains(Core_NullCall.text('a')); Core_NullCall.show('set contains', null); } catch (Exception e) { Core_NullCall.show('set contains', e); }
    try { noSet.addAll(Core_NullCall.textSet(new Set<String>())); Core_NullCall.show('set addAll', null); } catch (Exception e) { Core_NullCall.show('set addAll', e); }
    try { noMap.get(Core_NullCall.text('a')); Core_NullCall.show('map get', null); } catch (Exception e) { Core_NullCall.show('map get', e); }
    try { noMap.put(Core_NullCall.text('a'), Core_NullCall.text('b')); Core_NullCall.show('map put', null); } catch (Exception e) { Core_NullCall.show('map put', e); }
    try { noMap.putAll(Core_NullCall.textMap(new Map<String, String>())); Core_NullCall.show('map putAll', null); } catch (Exception e) { Core_NullCall.show('map putAll', e); }
    try { noMap.remove(Core_NullCall.text('a')); Core_NullCall.show('map remove', null); } catch (Exception e) { Core_NullCall.show('map remove', e); }
    try { noItem.plain(Core_NullCall.text('a')); Core_NullCall.show('class plain', null); } catch (Exception e) { Core_NullCall.show('class plain', e); }
    try { noItem.open(Core_NullCall.text('a')); Core_NullCall.show('class virtual', null); } catch (Exception e) { Core_NullCall.show('class virtual', e); }
    try { noItem.two(Core_NullCall.text('a'), Core_NullCall.whole(1)); Core_NullCall.show('class two', null); } catch (Exception e) { Core_NullCall.show('class two', e); }
    try { noItem.equals(Core_NullCall.any(1)); Core_NullCall.show('class equals', null); } catch (Exception e) { Core_NullCall.show('class equals', e); }
    try { noInterface.compareTo(Core_NullCall.any(1)); Core_NullCall.show('interface', null); } catch (Exception e) { Core_NullCall.show('interface', e); }
    try { noObject.equals(Core_NullCall.any(1)); Core_NullCall.show('object equals', null); } catch (Exception e) { Core_NullCall.show('object equals', e); }
    try { noInteger.equals(Core_NullCall.any(1)); Core_NullCall.show('integer equals', null); } catch (Exception e) { Core_NullCall.show('integer equals', e); }
    try { noLong.equals(Core_NullCall.any(1)); Core_NullCall.show('long equals', null); } catch (Exception e) { Core_NullCall.show('long equals', e); }
    try { noDecimal.equals(Core_NullCall.any(1)); Core_NullCall.show('decimal equals', null); } catch (Exception e) { Core_NullCall.show('decimal equals', e); }
    try { noDouble.equals(Core_NullCall.any(1)); Core_NullCall.show('double equals', null); } catch (Exception e) { Core_NullCall.show('double equals', e); }
    try { noBoolean.equals(Core_NullCall.any(1)); Core_NullCall.show('boolean equals', null); } catch (Exception e) { Core_NullCall.show('boolean equals', e); }
    try { noId.equals(Core_NullCall.any(1)); Core_NullCall.show('id equals', null); } catch (Exception e) { Core_NullCall.show('id equals', e); }
    try { noDate.equals(Core_NullCall.any(1)); Core_NullCall.show('date equals', null); } catch (Exception e) { Core_NullCall.show('date equals', e); }
    try { noDatetime.equals(Core_NullCall.any(1)); Core_NullCall.show('datetime equals', null); } catch (Exception e) { Core_NullCall.show('datetime equals', e); }
    try { noTime.equals(Core_NullCall.any(1)); Core_NullCall.show('time equals', null); } catch (Exception e) { Core_NullCall.show('time equals', e); }
    try { noEnum.equals(Core_NullCall.any(1)); Core_NullCall.show('enum equals', null); } catch (Exception e) { Core_NullCall.show('enum equals', e); }
    try { noDecimal.setScale(Core_NullCall.whole(1)); Core_NullCall.show('decimal setScale', null); } catch (Exception e) { Core_NullCall.show('decimal setScale', e); }
    try { noDecimal.divide(Core_NullCall.dec(1), Core_NullCall.whole(1)); Core_NullCall.show('decimal divide', null); } catch (Exception e) { Core_NullCall.show('decimal divide', e); }
    try { noDate.addDays(Core_NullCall.whole(1)); Core_NullCall.show('date addDays', null); } catch (Exception e) { Core_NullCall.show('date addDays', e); }
    try { noDatetime.format(Core_NullCall.text('a')); Core_NullCall.show('datetime format', null); } catch (Exception e) { Core_NullCall.show('datetime format', e); }
    try { noTime.addHours(Core_NullCall.whole(1)); Core_NullCall.show('time addHours', null); } catch (Exception e) { Core_NullCall.show('time addHours', e); }
    try { noException.setMessage(Core_NullCall.text('a')); Core_NullCall.show('exception setMessage', null); } catch (Exception e) { Core_NullCall.show('exception setMessage', e); }
    try { noException.initCause(Core_NullCall.error(new MathException())); Core_NullCall.show('exception initCause', null); } catch (Exception e) { Core_NullCall.show('exception initCause', e); }
    try { noRequest.setHeader(Core_NullCall.text('a'), Core_NullCall.text('b')); Core_NullCall.show('request setHeader', null); } catch (Exception e) { Core_NullCall.show('request setHeader', e); }
    try { noPattern.matcher(Core_NullCall.text('a')); Core_NullCall.show('pattern matcher', null); } catch (Exception e) { Core_NullCall.show('pattern matcher', e); }
    try { noType.isAssignableFrom((Type) Core_NullCall.any(String.class)); Core_NullCall.show('type isAssignableFrom', null); } catch (Exception e) { Core_NullCall.show('type isAssignableFrom', e); }
    try { noSObjectType.newSObject(null, Core_NullCall.any(1) == null); Core_NullCall.show('sobject type newSObject', null); } catch (Exception e) { Core_NullCall.show('sobject type newSObject', e); }
    try { noGenerator.writeString(Core_NullCall.text('a')); Core_NullCall.show('generator writeString', null); } catch (Exception e) { Core_NullCall.show('generator writeString', e); }
    try { lonely.Account.getSObject(Core_NullCall.text('a')); Core_NullCall.show('parent getSObject', null); } catch (Exception e) { Core_NullCall.show('parent getSObject', e); }
    try { lonely.Account.Name.contains(Core_NullCall.text('a')); Core_NullCall.show('parent field contains', null); } catch (Exception e) { Core_NullCall.show('parent field contains', e); }
    try { lonely.LastName.contains(Core_NullCall.text('a')); Core_NullCall.show('own field contains', null); } catch (Exception e) { Core_NullCall.show('own field contains', e); }
    try { holdsNull[0].contains(Core_NullCall.text('a')); Core_NullCall.show('element contains', null); } catch (Exception e) { Core_NullCall.show('element contains', e); }
    try { lonely.getSObject('Account').get(Core_NullCall.text('a')); Core_NullCall.show('result get', null); } catch (Exception e) { Core_NullCall.show('result get', e); }
    try { Core_NullCall.receiver(null).plain(Core_NullCall.text('a')); Core_NullCall.show('returned receiver', null); } catch (Exception e) { Core_NullCall.show('returned receiver', e); }
    try { noItem.next.plain(Core_NullCall.text('a')); Core_NullCall.show('field of null', null); } catch (Exception e) { Core_NullCall.show('field of null', e); }
    try { noItem.back(Core_NullCall.text('a')).contains(Core_NullCall.text('b')); Core_NullCall.show('call on a call on null', null); } catch (Exception e) { Core_NullCall.show('call on a call on null', e); }
    try { item.next.plain(Core_NullCall.text('a')); Core_NullCall.show('null field', null); } catch (Exception e) { Core_NullCall.show('null field', e); }
    try { ((Core_NullCall) noObject).plain(Core_NullCall.text('a')); Core_NullCall.show('cast', null); } catch (Exception e) { Core_NullCall.show('cast', e); }
    try { noItem.plain(noText.substring(Core_NullCall.whole(1))); Core_NullCall.show('argument on null', null); } catch (Exception e) { Core_NullCall.show('argument on null', e); }
    item.onFields();
}
Core_NullCall.failing = false;
try { noText?.contains(Core_NullCall.text('a')); Core_NullCall.show('safe text', null); } catch (Exception e) { Core_NullCall.show('safe text', e); }
try { noRecord?.getSObject(Core_NullCall.text('a')); Core_NullCall.show('safe record', null); } catch (Exception e) { Core_NullCall.show('safe record', e); }
try { noList?.add(Core_NullCall.text('a')); Core_NullCall.show('safe list', null); } catch (Exception e) { Core_NullCall.show('safe list', e); }
try { noMap?.get(Core_NullCall.text('a')); Core_NullCall.show('safe map', null); } catch (Exception e) { Core_NullCall.show('safe map', e); }
try { noItem?.two(Core_NullCall.text('a'), Core_NullCall.whole(1)); Core_NullCall.show('safe class', null); } catch (Exception e) { Core_NullCall.show('safe class', e); }
try { noInterface?.compareTo(Core_NullCall.any(1)); Core_NullCall.show('safe interface', null); } catch (Exception e) { Core_NullCall.show('safe interface', e); }
try { noObject?.equals(Core_NullCall.any(1)); Core_NullCall.show('safe object equals', null); } catch (Exception e) { Core_NullCall.show('safe object equals', e); }
try { noInteger?.equals(Core_NullCall.any(1)); Core_NullCall.show('safe integer equals', null); } catch (Exception e) { Core_NullCall.show('safe integer equals', e); }
try { lonely.Account?.getSObject(Core_NullCall.text('a')); Core_NullCall.show('safe parent', null); } catch (Exception e) { Core_NullCall.show('safe parent', e); }
try { Core_NullCall.receiver(null)?.plain(Core_NullCall.text('a')); Core_NullCall.show('safe returned receiver', null); } catch (Exception e) { Core_NullCall.show('safe returned receiver', e); }
try { noItem?.back(Core_NullCall.text('a')).contains(Core_NullCall.text('b')); Core_NullCall.show('safe rest of the chain', null); } catch (Exception e) { Core_NullCall.show('safe rest of the chain', e); }
try { item?.plain(Core_NullCall.text('a')); Core_NullCall.show('safe not null', null); } catch (Exception e) { Core_NullCall.show('safe not null', e); }
try { noText.contains(null); Core_NullCall.show('text contains null', null); } catch (Exception e) { Core_NullCall.show('text contains null', e); }
try { noList.addAll((List<String>) null); Core_NullCall.show('list addAll null', null); } catch (Exception e) { Core_NullCall.show('list addAll null', e); }
try { noMap.putAll((Map<String, String>) null); Core_NullCall.show('map putAll null', null); } catch (Exception e) { Core_NullCall.show('map putAll null', e); }
try { noRecord.get((String) null); Core_NullCall.show('record get null', null); } catch (Exception e) { Core_NullCall.show('record get null', e); }
try { noRequest.setHeader(null, null); Core_NullCall.show('request setHeader null', null); } catch (Exception e) { Core_NullCall.show('request setHeader null', e); }
try { noPattern.matcher(null); Core_NullCall.show('pattern matcher null', null); } catch (Exception e) { Core_NullCall.show('pattern matcher null', e); }
Core_NullCall.clear();
try { Core_NullCall.held.plain(Core_NullCall.fill()); Core_NullCall.show('field the argument fills', null); } catch (Exception e) { Core_NullCall.show('field the argument fills', e); }
Core_NullCall.clear();
try { Core_NullCall.heldText.contains(Core_NullCall.fill()); Core_NullCall.show('text the argument fills', null); } catch (Exception e) { Core_NullCall.show('text the argument fills', e); }
Core_NullCall.clear();
try { Core_NullCall.heldList.equals(Core_NullCall.fill()); Core_NullCall.show('list the argument fills', null); } catch (Exception e) { Core_NullCall.show('list the argument fills', e); }
Core_NullCall.fill();
try { Core_NullCall.held.plain(Core_NullCall.clear()); Core_NullCall.show('field the argument clears', null); } catch (Exception e) { Core_NullCall.show('field the argument clears', e); }
Core_NullCall.fill();
try { Core_NullCall.heldText.contains(Core_NullCall.clear()); Core_NullCall.show('text the argument clears', null); } catch (Exception e) { Core_NullCall.show('text the argument clears', e); }
