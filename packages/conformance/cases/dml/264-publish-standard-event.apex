// A standard platform event (FlowOrchestrationEvent, no Id in its schema): its Id reads null before and after a publish. (The publish itself is refused for the missing orchestrationInstanceId payload key, which Napex does not model.)
List<String> out = new List<String>();
FlowOrchestrationEvent e = new FlowOrchestrationEvent();
try { out.add('id before ' + e.Id); } catch (Exception x) { out.add('id before ' + x.getTypeName() + ' ' + x.getMessage()); }
out.add('type ' + e.getSObjectType());
List<Database.SaveResult> rs = EventBus.publish(new List<FlowOrchestrationEvent>{ e, new FlowOrchestrationEvent() });
out.add('results ' + rs.size());
try { out.add('id after ' + e.Id); } catch (Exception x) { out.add('id after ' + x.getTypeName() + ' ' + x.getMessage()); }
for (String s : out) System.debug(s);
