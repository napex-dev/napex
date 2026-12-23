List<String> out = new List<String>();
Task t = new Task(Subject = 'Minimal');
out.add('before ' + t.Status + ' ' + t.Priority + ' ' + t.IsClosed);
insert t;
out.add('after insert in memory ' + t.Status + ' ' + t.Priority + ' ' + t.IsClosed);
Task r = [SELECT Status, Priority, IsClosed, IsHighPriority FROM Task WHERE Id = :t.Id];
out.add('read back ' + r.Status + ' ' + r.Priority + ' ' + r.IsClosed + ' ' + r.IsHighPriority);
Task c = new Task(Subject = 'Closed', Status = 'Completed', Priority = 'High');
insert c;
Task rc = [SELECT Status, Priority, IsClosed, IsHighPriority FROM Task WHERE Id = :c.Id];
out.add('closed ' + rc.Status + ' ' + rc.Priority + ' ' + rc.IsClosed + ' ' + rc.IsHighPriority);
List<Task> closed = [SELECT Subject FROM Task WHERE IsClosed = true];
out.add('where closed ' + closed.size() + ' ' + closed[0].Subject);
out.add('where open ' + [SELECT COUNT() FROM Task WHERE IsClosed = false]);
c.Status = 'In Progress';
update c;
out.add('updated in memory ' + c.IsClosed);
out.add('updated ' + [SELECT IsClosed FROM Task WHERE Id = :c.Id].IsClosed);
out.add('closed count after ' + [SELECT COUNT() FROM Task WHERE IsClosed = true]);
r.Status = 'Completed';
update r;
out.add('reclosed ' + [SELECT IsClosed FROM Task WHERE Id = :t.Id].IsClosed);
Task nullStatus = new Task(Subject = 'NullStatus', Status = null);
try { insert nullStatus; out.add('null status ' + [SELECT Status FROM Task WHERE Id = :nullStatus.Id].Status); } catch (Exception e) { out.add('null status ' + e.getTypeName() + ' ' + e.getMessage()); }
Task bad = new Task(Subject = 'Bad', Status = 'Nope');
try { insert bad; out.add('bad status ok'); } catch (Exception e) { out.add('bad status ' + e.getTypeName() + ' ' + e.getMessage()); }
Task bp = new Task(Subject = 'BadPrio', Priority = 'Nope');
try { insert bp; out.add('bad priority ok'); } catch (Exception e) { out.add('bad priority ' + e.getTypeName() + ' ' + e.getMessage()); }
Event ev = new Event(Subject = 'E', StartDateTime = Datetime.newInstanceGmt(2030, 1, 1, 10, 0, 0), DurationInMinutes = 60);
insert ev;
Event er = [SELECT IsAllDayEvent, ShowAs, IsPrivate FROM Event WHERE Id = :ev.Id];
out.add('event ' + er.IsAllDayEvent + ' ' + er.ShowAs + ' ' + er.IsPrivate);
for (String s : out) System.debug(s);
