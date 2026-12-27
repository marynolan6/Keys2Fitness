Pod::Spec.new do |s|
  s.name = 'K2FShortcuts'
  s.version = '1.0.0'
  s.summary = 'Home screen actions for Keys2Fitness'
  s.author = 'Keys2Fitness'
  s.homepage = 'https://github.com/marynolan6/Keys2Fitness'
  s.source = { :git => 'https://github.com/marynolan6/Keys2Fitness.git' }
  s.license = { :type => 'MIT', :file => '../../../LICENSE' }
  s.swift_version = '5.9'
  s.platform = :ios, '16.4'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
end
