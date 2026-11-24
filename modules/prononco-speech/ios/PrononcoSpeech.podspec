Pod::Spec.new do |s|
  s.name           = 'PrononcoSpeech'
  s.version        = '1.0.0'
  s.summary        = 'Speaks words from their IPA with the system voice.'
  s.description    = 'Speaks words from their IPA with the system voice (AVSpeechSynthesizer).'
  s.author         = 'Reelang'
  s.homepage       = 'https://github.com/Reelang/esperanto-prononco'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,mm,swift}'
end
