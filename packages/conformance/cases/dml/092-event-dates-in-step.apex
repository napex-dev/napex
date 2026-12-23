List<String> out = new List<String>();
String fmt = 'yyyy-MM-dd HH:mm:ss';
void show(String label, Id id) {
  Event e = [SELECT StartDateTime, EndDateTime, ActivityDateTime, ActivityDate, DurationInMinutes, IsAllDayEvent, EndDate FROM Event WHERE Id = :id];
  out.add(label + ' start=' + e.StartDateTime?.formatGmt(fmt) + ' end=' + e.EndDateTime?.formatGmt(fmt) + ' adt=' + e.ActivityDateTime?.formatGmt(fmt) + ' ad=' + e.ActivityDate + ' dur=' + e.DurationInMinutes + ' allday=' + e.IsAllDayEvent + ' enddate=' + e.EndDate);
}
Datetime s = Datetime.newInstanceGmt(2030, 3, 4, 10, 15, 0);
Event a = new Event(Subject = 'start+dur', StartDateTime = s, DurationInMinutes = 90);
insert a;
out.add('in memory ' + a.EndDateTime?.formatGmt(fmt) + ' ' + a.ActivityDateTime?.formatGmt(fmt) + ' ' + a.ActivityDate);
show('start+dur', a.Id);
Event b = new Event(Subject = 'start+end', StartDateTime = s, EndDateTime = s.addMinutes(45));
insert b;
show('start+end', b.Id);
Event c = new Event(Subject = 'allday', IsAllDayEvent = true, ActivityDate = Date.newInstance(2030, 3, 4), DurationInMinutes = 1440);
try { insert c; show('allday date+dur', c.Id); } catch (Exception e) { out.add('allday date+dur ' + e.getTypeName() + ' ' + e.getMessage()); }
Event d = new Event(Subject = 'allday-start', IsAllDayEvent = true, StartDateTime = s, EndDateTime = s.addDays(1));
try { insert d; show('allday start+end', d.Id); } catch (Exception e) { out.add('allday start+end ' + e.getTypeName() + ' ' + e.getMessage()); }
Event f = new Event(Subject = 'activitydate-only', ActivityDateTime = s, DurationInMinutes = 30);
try { insert f; show('adt+dur', f.Id); } catch (Exception e) { out.add('adt+dur ' + e.getTypeName() + ' ' + e.getMessage()); }
Event g = new Event(Subject = 'date+dur', ActivityDate = Date.newInstance(2030, 3, 4), DurationInMinutes = 30);
try { insert g; show('date+dur', g.Id); } catch (Exception e) { out.add('date+dur ' + e.getTypeName() + ' ' + e.getMessage()); }
Event h = new Event(Subject = 'dur-only', DurationInMinutes = 30);
try { insert h; out.add('dur only ok'); } catch (Exception e) { out.add('dur only ' + e.getTypeName() + ' ' + e.getMessage()); }
Event i = new Event(Subject = 'start-only', StartDateTime = s);
try { insert i; show('start only', i.Id); } catch (Exception e) { out.add('start only ' + e.getTypeName() + ' ' + e.getMessage()); }
Event j = new Event(Subject = 'nothing');
try { insert j; out.add('nothing ok'); } catch (Exception e) { out.add('nothing ' + e.getTypeName() + ' ' + e.getMessage()); }
// updates
a.DurationInMinutes = 30;
try { update a; show('update dur', a.Id); } catch (Exception e) { out.add('update dur ' + e.getTypeName() + ' ' + e.getMessage()); }
a = [SELECT Id, StartDateTime, EndDateTime, DurationInMinutes FROM Event WHERE Id = :a.Id];
a.DurationInMinutes = 30;
a.EndDateTime = a.StartDateTime.addMinutes(30);
try { update a; show('update dur+end', a.Id); } catch (Exception e) { out.add('update dur+end ' + e.getTypeName() + ' ' + e.getMessage()); }
a.StartDateTime = s.addDays(1);
try { update a; show('update start', a.Id); } catch (Exception e) { out.add('update start ' + e.getTypeName() + ' ' + e.getMessage()); }
a = [SELECT Id, StartDateTime, EndDateTime, DurationInMinutes FROM Event WHERE Id = :a.Id];
a.StartDateTime = s.addDays(1);
a.EndDateTime = s.addDays(1).addMinutes(30);
try { update a; show('update start+end', a.Id); } catch (Exception e) { out.add('update start+end ' + e.getTypeName() + ' ' + e.getMessage()); }
a = [SELECT Id, StartDateTime, EndDateTime, DurationInMinutes FROM Event WHERE Id = :a.Id];
a.EndDateTime = a.StartDateTime.addMinutes(120);
try { update a; show('update end', a.Id); } catch (Exception e) { out.add('update end ' + e.getTypeName() + ' ' + e.getMessage()); }
// disagreeing
Event x1 = new Event(Subject = 'x1', StartDateTime = s, EndDateTime = s.addMinutes(45), DurationInMinutes = 10);
try { insert x1; show('disagree dur', x1.Id); } catch (Exception e) { out.add('disagree dur ' + e.getTypeName() + ' ' + e.getMessage()); }
Event x2 = new Event(Subject = 'x2', StartDateTime = s, EndDateTime = s.addMinutes(-5));
try { insert x2; show('end before start', x2.Id); } catch (Exception e) { out.add('end before start ' + e.getTypeName() + ' ' + e.getMessage()); }
Event x3 = new Event(Subject = 'x3', StartDateTime = s, ActivityDateTime = s.addHours(3), DurationInMinutes = 10);
try { insert x3; show('adt differs', x3.Id); } catch (Exception e) { out.add('adt differs ' + e.getTypeName() + ' ' + e.getMessage()); }
Event x4 = new Event(Subject = 'x4', StartDateTime = s, ActivityDate = Date.newInstance(2031, 1, 1), DurationInMinutes = 10);
try { insert x4; show('date differs', x4.Id); } catch (Exception e) { out.add('date differs ' + e.getTypeName() + ' ' + e.getMessage()); }
Event x5 = new Event(Subject = 'x5', StartDateTime = s, DurationInMinutes = -5);
try { insert x5; show('negative dur', x5.Id); } catch (Exception e) { out.add('negative dur ' + e.getTypeName() + ' ' + e.getMessage()); }
Event x6 = new Event(Subject = 'x6', StartDateTime = s, DurationInMinutes = 20000);
try { insert x6; show('long dur', x6.Id); } catch (Exception e) { out.add('long dur ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String l : out) System.debug(l.replaceAll('00U[A-Za-z0-9]{15}', 'ID'));
