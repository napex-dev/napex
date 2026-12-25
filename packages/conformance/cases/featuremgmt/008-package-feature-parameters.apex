// FeatureManagement's package parameters (Sb_ParamBoolean, Sb_ParamInteger, Sb_ParamDate, in the org's source): what a check gives before and after a set, a name that is no parameter, and a value of another type.
System.debug('boolean at start ' + FeatureManagement.checkPackageBooleanValue('Sb_ParamBoolean'));
System.debug('integer at start ' + FeatureManagement.checkPackageIntegerValue('Sb_ParamInteger'));
System.debug('date at start ' + FeatureManagement.checkPackageDateValue('Sb_ParamDate'));
FeatureManagement.setPackageBooleanValue('Sb_ParamBoolean', true);
FeatureManagement.setPackageIntegerValue('Sb_ParamInteger', 7);
FeatureManagement.setPackageDateValue('Sb_ParamDate', Date.newInstance(2024, 3, 5));
System.debug('boolean after ' + FeatureManagement.checkPackageBooleanValue('Sb_ParamBoolean'));
System.debug('integer after ' + FeatureManagement.checkPackageIntegerValue('Sb_ParamInteger'));
System.debug('date after ' + FeatureManagement.checkPackageDateValue('Sb_ParamDate'));
System.debug('name is case insensitive ' + FeatureManagement.checkPackageIntegerValue('sb_paraminteger'));
try { FeatureManagement.setPackageIntegerValue('Sb_Param_None', 5); } catch (Exception e) { System.debug('no such parameter: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { FeatureManagement.checkPackageDateValue('Sb_Param_None'); } catch (Exception e) { System.debug('check no such parameter: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { FeatureManagement.setPackageIntegerValue('Sb_ParamBoolean', 5); System.debug('integer into boolean ok'); } catch (Exception e) { System.debug('integer into boolean: ' + e.getTypeName() + ': ' + e.getMessage()); }
try { FeatureManagement.checkPackageBooleanValue('Sb_ParamInteger'); System.debug('boolean of integer ok'); } catch (Exception e) { System.debug('boolean of integer: ' + e.getTypeName() + ': ' + e.getMessage()); }
// The org keeps a parameter's value past the run: the case puts the source's values back.
FeatureManagement.setPackageBooleanValue('Sb_ParamBoolean', false);
FeatureManagement.setPackageIntegerValue('Sb_ParamInteger', 0);
FeatureManagement.setPackageDateValue('Sb_ParamDate', Date.newInstance(2020, 1, 1));
