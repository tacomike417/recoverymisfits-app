-- porch_148_profile_album.sql (24 Dec 2026, Mike: "you forgot to add their photos in the photos section").
-- Pictures that show in a profile's Photos tab without being posts. Fellowship of the Spirit get their 4 fun pictures each.
alter table porch_members add column if not exists album_paths text[];
update porch_members
set album_paths = array['/assets/house/'||handle||'/posts/fun1.webp','/assets/house/'||handle||'/posts/fun2.webp',
                        '/assets/house/'||handle||'/posts/fun3.webp','/assets/house/'||handle||'/posts/fun4.webp']
where handle in ('wildbill','doc','ebster','silky','iggy','aa3','wwjcd','godsquad','lois');
select handle, array_length(album_paths,1) as pics from porch_members
where handle in ('wildbill','doc','ebster','silky','iggy','aa3','wwjcd','godsquad','lois') order by handle;
