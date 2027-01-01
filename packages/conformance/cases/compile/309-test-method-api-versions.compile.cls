// apiVersion: 20.0
@IsTest private class Sb_Tv20IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 20.0
public class Sb_Tv20IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 20.0
public class Sb_Tv20testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 20.0
public class Sb_Tv20TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 20.0
@IsTest private class Sb_Tv20TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 24.0
public class Sb_Tv24IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 24.0
@IsTest(SeeAllData=true) private class Sb_Tv24IsTestAllData {
  @IsTest static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestBeside {
  @IsTest static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 24.0
public class Sb_Tv24testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 24.0
@IsTest(SeeAllData=true) private class Sb_Tv24testMethodAllData {
  testMethod static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodBeside {
  testMethod static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 24.0
public class Sb_Tv24TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 24.0
@IsTest(SeeAllData=true) private class Sb_Tv24TestSetupAllData {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupBeside {
  @TestSetup static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 24.0
@IsTest private class Sb_Tv24TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 27.0
public class Sb_Tv27IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 27.0
@IsTest(SeeAllData=true) private class Sb_Tv27IsTestAllData {
  @IsTest static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestBeside {
  @IsTest static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 27.0
public class Sb_Tv27testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 27.0
@IsTest(SeeAllData=true) private class Sb_Tv27testMethodAllData {
  testMethod static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodBeside {
  testMethod static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 27.0
public class Sb_Tv27TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 27.0
@IsTest(SeeAllData=true) private class Sb_Tv27TestSetupAllData {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupBeside {
  @TestSetup static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 27.0
@IsTest private class Sb_Tv27TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 28.0
public class Sb_Tv28IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 28.0
@IsTest(SeeAllData=true) private class Sb_Tv28IsTestAllData {
  @IsTest static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestBeside {
  @IsTest static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 28.0
public class Sb_Tv28testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 28.0
@IsTest(SeeAllData=true) private class Sb_Tv28testMethodAllData {
  testMethod static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodBeside {
  testMethod static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 28.0
public class Sb_Tv28TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 28.0
@IsTest(SeeAllData=true) private class Sb_Tv28TestSetupAllData {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupBeside {
  @TestSetup static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 28.0
@IsTest private class Sb_Tv28TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 36.0
public class Sb_Tv36IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 36.0
@IsTest(SeeAllData=true) private class Sb_Tv36IsTestAllData {
  @IsTest static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestBeside {
  @IsTest static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 36.0
public class Sb_Tv36testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 36.0
@IsTest(SeeAllData=true) private class Sb_Tv36testMethodAllData {
  testMethod static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodBeside {
  testMethod static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 36.0
public class Sb_Tv36TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 36.0
@IsTest(SeeAllData=true) private class Sb_Tv36TestSetupAllData {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupBeside {
  @TestSetup static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 36.0
@IsTest private class Sb_Tv36TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 50.0
public class Sb_Tv50IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 50.0
@IsTest(SeeAllData=true) private class Sb_Tv50IsTestAllData {
  @IsTest static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestBeside {
  @IsTest static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 50.0
public class Sb_Tv50testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 50.0
@IsTest(SeeAllData=true) private class Sb_Tv50testMethodAllData {
  testMethod static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodBeside {
  testMethod static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 50.0
public class Sb_Tv50TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 50.0
@IsTest(SeeAllData=true) private class Sb_Tv50TestSetupAllData {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupBeside {
  @TestSetup static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 50.0
@IsTest private class Sb_Tv50TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestParam {
  @IsTest static void m(Integer i) { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestReturns {
  @IsTest static Integer m() { return 1; }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestInstance {
  @IsTest void m() { }
}
// next class
// apiVersion: 65.0
public class Sb_Tv65IsTestPublic {
  @IsTest static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestTwice {
  @IsTest static void a() { }
  @IsTest static void b() { }
}
// next class
// apiVersion: 65.0
@IsTest(SeeAllData=true) private class Sb_Tv65IsTestAllData {
  @IsTest static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestBeside {
  @IsTest static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestNested {
  class Nest {
    @IsTest void m() { }
  }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65IsTestField {
  @IsTest static Integer f;
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodParam {
  testMethod static void m(Integer i) { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodReturns {
  testMethod static Integer m() { return 1; }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodInstance {
  testMethod void m() { }
}
// next class
// apiVersion: 65.0
public class Sb_Tv65testMethodPublic {
  testMethod static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodTwice {
  testMethod static void a() { }
  testMethod static void b() { }
}
// next class
// apiVersion: 65.0
@IsTest(SeeAllData=true) private class Sb_Tv65testMethodAllData {
  testMethod static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodBeside {
  testMethod static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodNested {
  class Nest {
    testMethod void m() { }
  }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodField {
  testMethod static Integer f;
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65testMethodBoth {
  @IsTest testMethod static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupParam {
  @TestSetup static void m(Integer i) { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupReturns {
  @TestSetup static Integer m() { return 1; }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupInstance {
  @TestSetup void m() { }
}
// next class
// apiVersion: 65.0
public class Sb_Tv65TestSetupPublic {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 65.0
@IsTest(SeeAllData=true) private class Sb_Tv65TestSetupAllData {
  @TestSetup static void m() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupBeside {
  @TestSetup static void a() { }
  @IsTest(SeeAllData=true) static void b() { }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupNested {
  class Nest {
    @TestSetup void m() { }
  }
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupField {
  @TestSetup static Integer f;
}
// next class
// apiVersion: 65.0
@IsTest private class Sb_Tv65TestSetupBoth {
  @IsTest @TestSetup static void m() { }
}
// next class
// apiVersion: 37.0
@IsTest private class Sb_Tv37TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 38.0
@IsTest private class Sb_Tv38TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 39.0
@IsTest private class Sb_Tv39TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 40.0
@IsTest private class Sb_Tv40TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 41.0
@IsTest private class Sb_Tv41TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 42.0
@IsTest private class Sb_Tv42TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 43.0
@IsTest private class Sb_Tv43TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 44.0
@IsTest private class Sb_Tv44TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 45.0
@IsTest private class Sb_Tv45TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 46.0
@IsTest private class Sb_Tv46TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 47.0
@IsTest private class Sb_Tv47TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 48.0
@IsTest private class Sb_Tv48TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 49.0
@IsTest private class Sb_Tv49TestSetupTwice {
  @TestSetup static void a() { }
  @TestSetup static void b() { }
}
// next class
// apiVersion: 23.0
@IsTest private class Sb_Tv23TestSetup {
  @TestSetup static void a() { }
}
