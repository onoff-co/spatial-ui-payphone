import { Box3, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import type { BufferGeometry, Material, Texture } from 'three'
import type { Product } from '../catalog'
import { showroomProductModel } from './spaceScene'

export function inspectModel(host:HTMLElement,product:Product) {
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{antialias:true})
  if (!context) return null
  const renderer=new WebGLRenderer({canvas,context})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
  const scene=new Scene()
  scene.background=new Color(0x19191a)
  const stage=new Group()
  const productModel=showroomProductModel(product.category,product.id)
  const bounds=new Box3().setFromObject(productModel)
  const center=bounds.getCenter(new Vector3())
  const size=bounds.getSize(new Vector3())
  productModel.position.sub(center)
  stage.add(productModel)
  const camera=new PerspectiveCamera(35,1,.1,45)
  const main=new DirectionalLight(0xf1ebe1,3.4);main.position.set(-4,5,7)
  const rim=new DirectionalLight(0xe4e9f0,1.5);rim.position.set(5,2,-6)
  scene.add(stage,main,rim,new HemisphereLight(0xd4d4d4,0x303035,1.05))
  host.replaceChildren(canvas)
  let zoom=1
  function draw() {
    const {clientWidth:width,clientHeight:height}=host
    if (!width || !height) return
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    const extent=Math.max(size.x,size.y,size.z)*1.55
    camera.position.set(0,extent*.36,extent/zoom*1.25)
    camera.lookAt(0,0,0)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  const observer=new ResizeObserver(draw)
  observer.observe(host)
  return {
    pose(yaw:number,factor:number){stage.rotation.y=yaw;zoom=factor;draw()},
    dispose() {
      observer.disconnect()
      const geometries=new Set<BufferGeometry>(),materials=new Set<Material>(),textures=new Set<Texture>()
      stage.traverse((object)=>{
        if(!(object instanceof Mesh)) return
        geometries.add(object.geometry)
        const mats:Material[]=Array.isArray(object.material)?object.material:[object.material]
        for(const mat of mats){materials.add(mat);if((mat instanceof MeshStandardMaterial||mat instanceof MeshBasicMaterial)&&mat.map)textures.add(mat.map)}
      })
      textures.forEach((item)=>item.dispose())
      geometries.forEach((item)=>item.dispose())
      materials.forEach((item)=>item.dispose())
      renderer.dispose();canvas.remove()
    },
  }
}

