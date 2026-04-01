#!/usr/bin/env python3
import os
import sys
import zipfile
import yaml

def main():
    skill_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    skill_md_path = os.path.join(skill_dir, "SKILL.md")
    
    if not os.path.exists(skill_md_path):
        print("Error: SKILL.md not found.")
        sys.exit(1)
        
    with open(skill_md_path, 'r') as f:
        content = f.read()
        
    if not content.startswith('---'):
        print("Error: SKILL.md must start with YAML frontmatter (---)")
        sys.exit(1)
        
    parts = content.split('---', 2)
    if len(parts) < 3:
        print("Error: Invalid YAML frontmatter in SKILL.md")
        sys.exit(1)
        
    frontmatter = yaml.safe_load(parts[1])
    skill_name = frontmatter.get('name')
    
    if not skill_name:
        print("Error: 'name' field missing in YAML frontmatter")
        sys.exit(1)
        
    output_filename = f"{skill_name}.skill"
    output_path = os.path.join(skill_dir, output_filename)
    
    print(f"Packaging skill: {skill_name} into {output_path}")
    
    with zipfile.ZipFile(output_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(skill_dir):
            if '.git' in dirs:
                dirs.remove('.git')
            if output_filename in files:
                files.remove(output_filename)
                
            for file in files:
                if file.endswith('.pyc') or file == '.DS_Store':
                    continue
                    
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, skill_dir)
                zipf.write(file_path, arcname)
                print(f"  Adding: {arcname}")
                
    print("\nPackaging complete!")

if __name__ == "__main__":
    main()
